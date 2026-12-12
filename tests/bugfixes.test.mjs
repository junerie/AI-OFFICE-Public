// Tests for the 2026-12-11 review bug fixes:
// 1. visitor Q&A is never reused in public chika (aggregate stats only)
// 2. paid Claude calls have a daily cap with graceful fallback
// 4. Messenger webhook retries are deduped by message ID
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

class FakeKV {
    constructor() { this.map = new Map(); }
    async get(key, opts) {
        const v = this.map.get(key);
        if (v === undefined) return null;
        return opts?.type === 'json' || opts === 'json' ? JSON.parse(v) : v;
    }
    async put(key, value) { this.map.set(key, value); }
}

function geminiResponse(text) {
    return new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text }] } }]
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

test('chika never includes a visitor question, even from legacy records', async () => {
    const env = { MEMORY: new FakeKV(), GEMINI_API_KEY: 'test-gemini-key' };
    const secretQ = 'Ang sikreto kong tanong tungkol sa utang ko';
    await env.MEMORY.put('visitor_memories_v1', JSON.stringify([
        { id: 'old1', botId: 'maya', q: secretQ, a: 'sikretong sagot', ts: Date.now() }
    ]));
    const realFetch = globalThis.fetch;
    let promptSeen = '';
    globalThis.fetch = async (url, opts) => {
        promptSeen = String(opts?.body || '');
        return geminiResponse(JSON.stringify({ lines: [
            { botId: 'maya', text: 'May bumisita sa office!' },
            { botId: 'kael', text: 'Nakita ko sa CCTV, maayos naman.' }
        ] }));
    };
    try {
        const res = await worker.fetch(new Request('https://ai-office.example/api/chika'), env, {});
        const data = await res.json();
        assert.equal(data.ok, true);
        assert.ok(!promptSeen.includes(secretQ), 'visitor question must not reach the chika prompt');
        assert.ok(!JSON.stringify(data).includes(secretQ));
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('paid Claude live chat stops at the daily cap with a graceful reply', async () => {
    const env = {
        MEMORY: new FakeKV(),
        ANTHROPIC_API_KEY: 'test-anthropic-key',
        CLAUDE_DAILY_LIMIT: '0'
    };
    await env.MEMORY.put('live_state_v1', JSON.stringify({ live: true, since: Date.now() }));
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => { throw new Error('paid API must not be called past the cap'); };
    try {
        const res = await worker.fetch(new Request('https://ai-office.example/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Origin: 'https://ai-office.example' },
            body: JSON.stringify({ botId: 'maya', message: 'Kumusta ka?' })
        }), env, { waitUntil: () => {} });
        const data = await res.json();
        assert.equal(data.ok, true);
        assert.match(data.reply, /daily limit/i);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Messenger webhook retry with same message ID is processed once', async () => {
    const secret = 'test-app-secret';
    const env = { MEMORY: new FakeKV(), GEMINI_API_KEY: 'test-gemini-key', FB_APP_SECRET: secret };
    const body = JSON.stringify({
        object: 'page',
        entry: [{ messaging: [{
            sender: { id: 'psid-1' },
            message: { mid: 'mid.123', text: 'Hello po, paano mag-follow?' }
        }] }]
    });
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
    const hex = [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');

    const realFetch = globalThis.fetch;
    let aiCalls = 0;
    globalThis.fetch = async () => {
        aiCalls++;
        return geminiResponse(JSON.stringify({ action: 'reply', type: 'tanong', reply: 'Pindutin po ang Follow button.', reason: '' }));
    };
    try {
        for (let i = 0; i < 2; i++) {
            let waited;
            const res = await worker.fetch(new Request('https://ai-office.example/api/fb/webhook', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': 'sha256=' + hex },
                body
            }), env, { waitUntil: (p) => { waited = p; } });
            assert.equal(res.status, 200);
            if (waited) await waited;
        }
        assert.equal(aiCalls, 1, 'retry must not trigger a second AI reply');
        const drafts = JSON.parse(env.MEMORY.map.get('fbbot_drafts_v1') || '[]');
        assert.equal(drafts.length, 1);
    } finally {
        globalThis.fetch = realFetch;
    }
});
