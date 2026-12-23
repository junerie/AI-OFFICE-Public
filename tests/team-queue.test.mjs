// Tests for the team trend queue (Luna/Kael/Orin finds -> Muse scripts and videos; Zara = Messenger/comments).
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
    return { MEMORY: new FakeKV(), TEAM_API_KEY: TEAM_KEY, SCAN_GEMINI: 'on', ...extra };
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
        body: { botId: 'orin', items: [{ ...FIND, title: 'Iba ito', sourceUrl: 'http://example.com/x' }] }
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

        // Zara no longer scans: Messenger + Page comments only
        res = await worker.fetch(req('/api/team/scan', { method: 'POST', body: { bot: 'zara' } }), env, {});
        assert.equal(res.status, 400);

        // Kael (OFW updates) can be triggered by hand too
        res = await worker.fetch(req('/api/team/scan', { method: 'POST', body: { bot: 'kael' } }), env, {});
        data = await res.json();
        assert.equal(data.results[0].botId, 'kael');
        assert.equal(data.results[0].added, 1);

        // Orin (markets) can also be triggered by hand
        res = await worker.fetch(req('/api/team/scan', { method: 'POST', body: { bot: 'orin' } }), env, {});
        data = await res.json();
        assert.equal(data.results[0].botId, 'orin');
        assert.equal(data.results[0].added, 1);

        // Scheduled PHT scans: Luna at 01:00 UTC, Kael 15 min later in his own run (Maya choice gate: no auto-script) (Orin follows US market time; Zara is Messenger/comments)
        for (const iso of ['2026-12-16T01:00:00Z', '2026-12-16T01:15:00Z']) {
            const waits = [];
            await worker.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.parse(iso) }, env, { waitUntil: (p) => { waits.push(p); } });
            await Promise.all(waits);
        }

        res = await worker.fetch(req('/api/team/queue?status=new&limit=50'), env, {});
        data = await res.json();
        assert.equal(data.items.length, 5); // 3 manual (luna, kael, orin) + luna and kael from PHT cron; items stay new until Junerie chooses
        assert.deepEqual(new Set(data.items.map(i => i.botId)), new Set(['luna', 'kael', 'orin']));
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('scheduled scan stays off until TEAM_API_KEY is set', async () => {
    const env = makeEnv({ TEAM_API_KEY: '', GEMINI_API_KEY: 'test-gemini-key' });
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => { throw new Error('AI must not be called'); };
    try {
        const waits = [];
        await worker.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.parse('2026-12-16T01:00:00Z') }, env, { waitUntil: (p) => { waits.push(p); } });
        await Promise.all(waits); // resolves without touching the AI providers
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('queue item can carry Maya script and script_ready status', async () => {
    const env = makeEnv();
    const script = '[excited] Alam mo ba? ' + 'fact '.repeat(200) + '\n[pause]\n[warmly] paliwanag.';
    let res = await worker.fetch(req('/api/team/queue', { method: 'POST', body: { botId: 'maya', items: [{ ...FIND, title: 'May script na', sourceUrl: 'https://example.com/may-script', script, caption: 'caption', comment: 'comment', scriptSources: 'Example News 2026 https://example.com/may-script' }] } }), env, {});
    let data = await res.json();
    assert.equal(data.added, 1);
    assert.equal(data.items[0].status, 'script_ready');
    assert.ok(data.items[0].script.includes('[pause]'));
    res = await worker.fetch(req('/api/team/queue?status=script_ready'), env, {});
    data = await res.json();
    assert.equal(data.items.length, 1);
});

test('Orin scan follows US market time across DST', async () => {
    const env = makeEnv({ GEMINI_API_KEY: 'fake-key' });
    const realFetch = globalThis.fetch;
    let geminiCalls = 0;
    globalThis.fetch = async () => {
        geminiCalls++;
        const payload = { items: [{ ...FIND, title: 'Market ' + geminiCalls, sourceUrl: 'https://example.com/market-' + geminiCalls }] };
        return new Response(JSON.stringify({
            candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }]
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    const run = async (cron, iso) => {
        const before = geminiCalls;
        const waits = [];
        await worker.scheduled({ cron, scheduledTime: Date.parse(iso) }, env, { waitUntil: (p) => { waits.push(p); } });
        await Promise.all(waits);
        return geminiCalls > before; // true when the scan actually ran
    };
    try {
        // EST (winter): 14:00 UTC = 09:00 ET pre-market, Mon 2026-12-14
        assert.equal(await run('*/15 * * * *', '2026-12-14T14:00:00Z'), true);
        // EST: 13:00 UTC = 08:00 ET -> DST gate skips, no AI call
        assert.equal(await run('*/15 * * * *', '2026-12-14T13:00:00Z'), false);
        // EDT (summer): 13:00 UTC = 09:00 ET, Mon 2026-07-13
        assert.equal(await run('*/15 * * * *', '2026-07-13T13:00:00Z'), true);
        // EDT: 20:30 UTC = 16:30 ET after close runs; 21:30 UTC = 17:30 ET skips
        assert.equal(await run('*/15 * * * *', '2026-07-13T20:30:00Z'), true);
        assert.equal(await run('*/15 * * * *', '2026-07-13T21:30:00Z'), false);
        const res = await worker.fetch(req('/api/team/queue?status=new&limit=50'), env, {});
        const data = await res.json();
        assert.equal(data.items.length, 3);
        assert.ok(data.items.every(i => i.botId === 'orin'));
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Luna added job: rights and removed/changed benefits under laws, neutral with evidence', async () => {
    const { readFile } = await import('node:fs/promises');
    const src = await readFile(new URL('../src/worker.js', import.meta.url), 'utf8');
    for (const needle of [
        'FILIPINO RIGHTS UNDER LAWS',
        'REMOVED, REDUCED, EXPIRED, or CHANGED',
        'law name and year',
        'evidence of any removal or change',
        'current equivalent or replacement benefit',
        'no partisan claims without documentary proof',
        'label any unproven claim as an allegation'
    ]) assert.ok(src.includes(needle), 'missing: ' + needle);
});
