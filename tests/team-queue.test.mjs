// Tests for the Phase 1 team trend queue (Luna/Zara -> Muse).
// Run with: npm test   (node --test, no dependencies)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const TEAM_KEY = 'test-team-key-that-is-long-enough-1234';

class FakeKV {
    constructor() { this.map = new Map(); }
    async get(key, opts) {
        const v = this.map.get(key);
        if (v === undefined) return null;
        return opts?.type === 'json' ? JSON.parse(v) : v;
    }
    async put(key, value) { this.map.set(key, value); }
}

function makeEnv(extra = {}) {
    return { MEMORY: new FakeKV(), TEAM_API_KEY: TEAM_KEY, ...extra };
}

function req(path, { method = 'GET', body, key = TEAM_KEY } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (key) headers['X-Team-Key'] = key;
    return new Request('https://ai-office.example' + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    });
}

const FIND = {
    title: 'Robot na nagpa-pack sa warehouse',
    summary: 'May humanoid robots nang ipinapadala sa totoong warehouses para mag-pick at mag-pack.',
    why: 'Direktang tatama sa factory at warehouse workers.',
    hook: 'Robot na ang katrabaho mo sa warehouse. Handa ka ba?',
    audience: 'factory workers, OFW',
    sourceName: 'Example News',
    sourceUrl: 'https://example.com/robot-warehouse',
    score: 9
};

test('team API fails closed when TEAM_API_KEY is not configured', async () => {
    const env = makeEnv({ TEAM_API_KEY: '' });
    const res = await worker.fetch(req('/api/team/queue'), env, {});
    assert.equal(res.status, 503);
});

test('team API rejects a wrong or missing key', async () => {
    const env = makeEnv();
    assert.equal((await worker.fetch(req('/api/team/queue', { key: 'wrong-key-wrong-key-wrong' }), env, {})).status, 401);
    assert.equal((await worker.fetch(req('/api/team/queue', { key: null }), env, {})).status, 401);
});

test('add, dedupe, list, and update a queue item', async () => {
    const env = makeEnv();

    let res = await worker.fetch(req('/api/team/queue', { method: 'POST', body: { botId: 'luna', items: [FIND] } }), env, {});
    let data = await res.json();
    assert.equal(data.added, 1);
    const id = data.items[0].id;
    assert.equal(data.items[0].status, 'new');

    // Same source + title again: duplicate, skipped
    res = await worker.fetch(req('/api/team/queue', { method: 'POST', body: { botId: 'luna', items: [FIND] } }), env, {});
    data = await res.json();
    assert.equal(data.added, 0);
    assert.equal(data.skipped, 1);

    // Items without an https source cannot be fact-checked: rejected
    res = await worker.fetch(req('/api/team/queue', {
        method: 'POST',
        body: { botId: 'zara', items: [{ ...FIND, title: 'Iba ito', sourceUrl: 'http://example.com/x' }] }
    }), env, {});
    data = await res.json();
    assert.equal(data.added, 0);

    // Muse reads new items, then writes the status back
    res = await worker.fetch(req('/api/team/queue?status=new'), env, {});
    data = await res.json();
    assert.equal(data.items.length, 1);

    res = await worker.fetch(req('/api/team/queue/update', {
        method: 'POST',
        body: { id, status: 'scheduled', note: 'Approved ni Sir Junerie', videoUrl: 'https://facebook.com/reel/123' }
    }), env, {});
    data = await res.json();
    assert.equal(data.item.status, 'scheduled');
    assert.equal(data.item.videoUrl, 'https://facebook.com/reel/123');

    res = await worker.fetch(req('/api/team/queue?status=new'), env, {});
    data = await res.json();
    assert.equal(data.items.length, 0);
});

test('update rejects unknown status and unknown id', async () => {
    const env = makeEnv();
    let res = await worker.fetch(req('/api/team/queue/update', { method: 'POST', body: { id: 'x', status: 'viral' } }), env, {});
    assert.equal(res.status, 400);
    res = await worker.fetch(req('/api/team/queue/update', { method: 'POST', body: { id: 'missing', status: 'picked' } }), env, {});
    assert.equal(res.status, 404);
});

test('trend scan queues searched finds and the cron trigger runs it', async () => {
    const env = makeEnv({ GEMINI_API_KEY: 'test-gemini-key' });
    const realFetch = globalThis.fetch;
    let geminiCalls = 0;
    globalThis.fetch = async (url) => {
        assert.match(String(url), /generativelanguage\.googleapis\.com/);
        geminiCalls++;
        const payload = { items: [{ ...FIND, title: 'Trend ' + geminiCalls, sourceUrl: 'https://example.com/trend-' + geminiCalls }] };
        return new Response(JSON.stringify({
            candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }]
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    try {
        // Manual scan (Muse or admin triggers one bot)
        let res = await worker.fetch(req('/api/team/scan', { method: 'POST', body: { bot: 'luna' } }), env, {});
        let data = await res.json();
        assert.equal(data.results[0].added, 1);

        // Scheduled scan runs both bots
        let waited;
        await worker.scheduled({ cron: '0 1 * * *' }, env, { waitUntil: (p) => { waited = p; } });
        await waited;

        res = await worker.fetch(req('/api/team/queue?status=new&limit=50'), env, {});
        data = await res.json();
        assert.equal(data.items.length, 3); // 1 manual + luna + zara from cron
        assert.deepEqual(new Set(data.items.map(i => i.botId)), new Set(['luna', 'zara']));
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('scheduled scan stays off until TEAM_API_KEY is set', async () => {
    const env = makeEnv({ TEAM_API_KEY: '', GEMINI_API_KEY: 'test-gemini-key' });
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => { throw new Error('AI must not be called'); };
    try {
        let waited;
        await worker.scheduled({ cron: '0 9 * * *' }, env, { waitUntil: (p) => { waited = p; } });
        await waited; // resolves without touching the AI providers
    } finally {
        globalThis.fetch = realFetch;
    }
});
