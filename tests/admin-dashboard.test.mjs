// Admin Dashboard (Sir Junerie, 2026-12-18): Live Control became an admin
// dashboard that shows every bot's task, last/next run, and problems.
// Run with: npm test   (node --test, no dependencies)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const PIN = 'test-admin-pin-12345';
const TEAM_KEY = 'test-team-key-that-is-long-enough-1234';

class FakeKV {
    constructor() { this.map = new Map(); this.puts = 0; }
    async get(key, opts) {
        const v = this.map.get(key);
        if (v === undefined) return null;
        return (opts === 'json' || opts?.type === 'json') ? JSON.parse(v) : v;
    }
    async put(key, value) { this.puts++; this.map.set(key, value); }
    async delete(key) { this.map.delete(key); }
}

const makeEnv = (extra = {}) => ({
    MEMORY: new FakeKV(), LIVE_ADMIN_PIN: PIN, TEAM_API_KEY: TEAM_KEY,
    GEMINI_API_KEY: 'secret-gemini-value', GROQ_API_KEY: 'secret-groq-value', ...extra
});
const dash = (env, pin = PIN) => worker.fetch(new Request('https://ai-office.example/api/admin/dashboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://ai-office.example', 'CF-Connecting-IP': '203.0.113.' + Math.floor(Math.random() * 200) },
    body: JSON.stringify({ pin })
}), env, { waitUntil: () => {} });

test('dashboard needs the admin PIN and an allowed origin', async () => {
    const env = makeEnv();
    assert.equal((await dash(env, 'wrong-pin-000000000')).status, 401);
    const other = await worker.fetch(new Request('https://ai-office.example/api/admin/dashboard', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: JSON.stringify({ pin: PIN })
    }), env, {});
    assert.equal(other.status, 403);
    const get = await worker.fetch(new Request('https://ai-office.example/api/admin/dashboard'), env, {});
    assert.equal(get.status, 405);
});

test('dashboard lists every bot task and surfaces scan errors as problems', async () => {
    const env = makeEnv();
    await env.MEMORY.put('team_scan_status_v1', JSON.stringify({
        kael: { at: new Date().toISOString(), ok: false, trigger: 'cron', added: 0, skipped: 0, error: 'No searched answer from AI providers. Gemini 429 Quota exceeded | Groq 429 Rate limit' },
        luna: { at: new Date().toISOString(), ok: true, trigger: 'cron', added: 2, skipped: 0, reason: null },
        orin: { at: new Date().toISOString(), ok: true, trigger: 'cron', added: 0, skipped: 0, reason: 'no_finds' }
    }));
    const res = await dash(env);
    assert.equal(res.status, 200);
    const d = await res.json();
    assert.equal(d.ok, true);
    const ids = d.bots.map(b => b.id);
    for (const id of ['luna', 'kael', 'orin', 'zara', 'muse', 'chat']) assert.ok(ids.includes(id), id + ' card');
    const kael = d.bots.find(b => b.id === 'kael');
    assert.equal(kael.state, 'error');
    assert.match(kael.problem, /Gemini 429/);
    assert.ok(kael.nextAt, 'next scan time shown');
    assert.equal(d.bots.find(b => b.id === 'orin').state, 'warn');
    assert.ok(!ids.includes('maya'), 'Maya no longer has a script card');
    assert.ok(d.problems.some(p => p.startsWith('Kael: ') && /Groq 429/.test(p)));
    // Never leak secrets: only whether a key is set.
    const text = JSON.stringify(d);
    assert.ok(!text.includes('secret-gemini-value') && !text.includes(TEAM_KEY) && !text.includes(PIN));
    assert.equal(d.keys.GEMINI_API_KEY, true);
    assert.equal(d.keys.FB_PAGE_TOKEN, false);
});

test('a scheduled scan that never recorded anything shows as a problem', async () => {
    const env = makeEnv();
    // Luna's last record is two days old: her latest 9:00/17:00 PHT run is missing.
    await env.MEMORY.put('team_scan_status_v1', JSON.stringify({
        luna: { at: new Date(Date.now() - 2 * 86400000).toISOString(), ok: true, trigger: 'cron', added: 1, skipped: 0 }
    }));
    const d = await (await dash(env)).json();
    const luna = d.bots.find(b => b.id === 'luna');
    assert.equal(luna.state, 'error');
    assert.match(luna.problem, /Hindi tumakbo o hindi natapos/);
});

test('scans stay off without TEAM_API_KEY and say so', async () => {
    const env = makeEnv({ TEAM_API_KEY: '' });
    const d = await (await dash(env)).json();
    for (const id of ['luna', 'kael', 'orin']) assert.equal(d.bots.find(b => b.id === id).state, 'off');
});

test('comment team results are recorded for the dashboard without visitor text, and idle runs are not rewritten every 15 min', async () => {
    const env = makeEnv({ FB_PAGE_TOKEN: 'secret-page-token' });
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'Invalid OAuth access token.' } }), { status: 400 });
    try {
        const run = async (iso) => {
            const waits = [];
            await worker.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.parse(iso) }, env, { waitUntil: (p) => { waits.push(p); } });
            await Promise.all(waits);
        };
        await run('2026-12-16T03:00:00Z');
        const first = JSON.parse(env.MEMORY.map.get('bot_task_status_v1')).comments;
        assert.equal(first.ok, false);
        assert.match(first.error, /OAuth/);
        const putsAfterFirst = env.MEMORY.puts;
        await run('2026-12-16T03:15:00Z'); // same error again: no new KV write
        assert.equal(env.MEMORY.puts, putsAfterFirst);
        const d = await (await dash(env)).json();
        const zara = d.bots.find(b => b.id === 'zara');
        assert.equal(zara.state, 'error');
        assert.match(zara.problem, /OAuth/);
        assert.ok(!JSON.stringify(d).includes('secret-page-token'));
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Maya script route is retired: Muse writes scripts (no AI call)', async () => {
    const env = makeEnv();
    const realFetch = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = async () => { calls++; return new Response('{}'); };
    try {
        const res = await worker.fetch(new Request('https://ai-office.example/api/team/script', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Team-Key': TEAM_KEY }, body: JSON.stringify({})
        }), env, {});
        assert.equal(res.status, 410);
        assert.match((await res.json()).error, /Muse/);
        assert.equal(calls, 0);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Gemini quota card counts calls per user (chat, IG) and flags 429s', async () => {
    const env = makeEnv({ GROQ_API_KEY: '' });
    const realFetch = globalThis.fetch;
    let n = 0;
    globalThis.fetch = async (url) => {
        if (!String(url).includes('generativelanguage')) throw new Error('unexpected ' + url);
        n++;
        if (n === 1) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Hello!' }] } }] }), { status: 200 });
        return new Response(JSON.stringify({ error: { message: 'Quota exceeded' } }), { status: 429 });
    };
    try {
        await worker.fetch(new Request('https://ai-office.example/api/chat', {
            method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://ai-office.example' },
            body: JSON.stringify({ botId: 'luna', message: 'Kumusta ka?' })
        }), env, { waitUntil: () => {} });
        await worker.fetch(new Request('https://ai-office.example/api/chat', {
            method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://ai-office.example' },
            body: JSON.stringify({ botId: 'luna', message: 'Ano balita?' })
        }), env, { waitUntil: () => {} });
        const d = await (await dash(env)).json();
        const card = d.bots.find(b => b.id === 'gemini');
        assert.ok(card, 'gemini card');
        const text = card.details.join('\n');
        assert.match(text, /Office chat: \d+ calls \(1\/2 pumasa, 1× 429\)/);
        assert.equal(card.state, 'warn');
        assert.match(card.problem, /Office chat/);
    } finally {
        globalThis.fetch = realFetch;
    }
});
