// Zara/Dex technical/legal comment rule (Junerie, 2026-12-16): fact-check
// with search first, base the answer on the law / official advisory with a
// citation, never guess; without a grounded, cited answer, escalate to Muse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

class FakeKV {
    constructor() { this.map = new Map(); }
    async get(key, opts) {
        const v = this.map.get(key);
        if (v === undefined) return null;
        const json = opts === 'json' || opts?.type === 'json';
        return json ? JSON.parse(v) : v;
    }
    async put(key, value) { this.map.set(key, value); }
}

const COMMENT = 'Nag-resign po ako noong November 25, makukuha ko pa ba ang 13th month pay ko?';

function makeEnv(extra = {}) {
    return { MEMORY: new FakeKV(), FB_PAGE_TOKEN: 'page-token', FB_BOT_MODE: 'review', ...extra };
}

// Mock Graph API (one post, one legal comment) + Gemini (given reply text).
function mockFetch(aiReply, seen) {
    return async (url, init = {}) => {
        const u = String(url);
        if (u.includes('generativelanguage.googleapis.com')) {
            const body = JSON.parse(init.body || '{}');
            seen.search = Boolean(body.tools?.some(t => t.google_search));
            seen.system = body.systemInstruction?.parts?.[0]?.text || '';
            return new Response(JSON.stringify({
                candidates: [{ content: { parts: [{ text: aiReply }] } }]
            }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        const json = (obj) => new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json' } });
        if (u.includes('/me?')) return json({ id: 'page1', name: 'Agentic Office', category: 'Page' });
        if (u.includes('/page1/posts')) return json({ data: [{ id: 'post1', message: '13th month pay deadline video' }] });
        if (u.includes('/post1/comments')) return json({ data: [{ id: 'c1', message: COMMENT, from: { id: 'user1' }, created_time: new Date().toISOString(), comments: { data: [] } }] });
        throw new Error('unexpected fetch ' + u);
    };
}

async function runCommentCron(env) {
    let waited;
    await worker.scheduled({ cron: '*/15 * * * *' }, env, { waitUntil: (p) => { waited = p; } });
    await waited;
    const drafts = JSON.parse(env.MEMORY.map.get('fbbot_drafts_v1') || '[]');
    assert.equal(drafts.length, 1);
    return drafts[0].reply;
}

test('legal question: search-grounded, cited answer from Zara is drafted', async () => {
    const seen = {};
    const realFetch = globalThis.fetch;
    globalThis.fetch = mockFetch(JSON.stringify({
        action: 'reply', type: 'tanong',
        reply: 'Opo, ayon sa DOLE Labor Advisory No. 21, Series of 2026, kasama ang nag-resign na may at least 1 month service; proportionate ang halaga at deadline ay December 24, 2026. General info lang po ito, hindi legal advice.',
        reason: 'legal, cited'
    }), seen);
    try {
        const reply = await runCommentCron(makeEnv({ GEMINI_FB_API_KEY: 'test-key' }));
        assert.equal(seen.search, true); // fact-check search ran before commenting
        assert.match(seen.system, /DOLE Labor Advisory/);
        assert.match(reply, /DOLE Labor Advisory No\. 21/);
        assert.match(reply, /— Zara$/);
    } finally { globalThis.fetch = realFetch; }
});

test('legal question: uncited substantive answer is replaced by checking/escalation reply', async () => {
    const seen = {};
    const realFetch = globalThis.fetch;
    globalThis.fetch = mockFetch(JSON.stringify({
        action: 'reply', type: 'tanong',
        reply: 'Opo, makukuha mo iyan nang buo bago mag-Pasko, sigurado iyan.',
        reason: 'legal, no citation'
    }), seen);
    try {
        const reply = await runCommentCron(makeEnv({ GEMINI_FB_API_KEY: 'test-key' }));
        assert.match(reply, /iche-check muna/);
        assert.match(reply, /Muse/);
        assert.doesNotMatch(reply, /nang buo/);
        assert.match(reply, /— Zara$/);
    } finally { globalThis.fetch = realFetch; }
});

test('legal question without search available: escalates instead of guessing', async () => {
    const seen = {};
    const realFetch = globalThis.fetch;
    globalThis.fetch = mockFetch('{}', seen);
    try {
        const reply = await runCommentCron(makeEnv()); // no Gemini keys at all
        assert.match(reply, /iche-check muna/);
        assert.match(reply, /Muse/);
        assert.match(reply, /— Zara$/);
    } finally { globalThis.fetch = realFetch; }
});
