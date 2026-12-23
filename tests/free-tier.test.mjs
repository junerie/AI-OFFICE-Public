// Free-tier guards (2026-12-16): Flash-Lite routing, Qwen-only scans (2026-12-21),
// FB budget 25, visitor-chat daily cap, longer chika cache.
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
const env = (extra = {}) => ({ MEMORY: new FakeKV(), TEAM_API_KEY: TEAM_KEY, GEMINI_API_KEY: 'test-gemini-key', ...extra });
const req = (path, body) => new Request('https://ai-office.example' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Team-Key': TEAM_KEY },
    body: JSON.stringify(body)
});
const FIND = {
    title: 'Find', summary: 'Facts.', why: 'Workers.', hook: 'Alam mo ba?',
    audience: 'OFW', sourceName: 'Example', sourceUrl: 'https://example.com/a', score: 9
};
const scriptJson = JSON.stringify({
    script: '[excited] Alam mo ba? ' + 'fact '.repeat(200) + '\n[pause]\n[warmly] paliwanag at ending.',
    caption: 'caption', comment: 'comment', scriptSources: 'Example 2026 https://example.com/a'
});
function mockGemini(counter) {
    const real = globalThis.fetch;
    globalThis.fetch = async (url) => {
        counter.urls.push(String(url));
        return new Response(JSON.stringify({
            candidates: [{ content: { parts: [{ text: scriptJson }] } }]
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    return () => { globalThis.fetch = real; };
}

test('scans never touch Gemini by default: RSS + Qwen answers', async () => {
    const calls = [];
    const real = globalThis.fetch;
    const rss = '<rss><channel><item><title>DMW advisory para sa OFW</title><link>https://news.example/dmw</link><pubDate>' + new Date().toUTCString() + '</pubDate><description>Bagong advisory.</description></item></channel></rss>';
    globalThis.fetch = async (url) => {
        calls.push(String(url));
        if (String(url).includes('generativelanguage')) throw new Error('Gemini must not be called by a scan');
        return new Response(rss, { status: 200, headers: { 'Content-Type': 'application/rss+xml' } });
    };
    const AI = { run: async () => ({ response: JSON.stringify({ items: [{ ref: 1, title: 'DMW advisory', summary: 'Bagong advisory.', why: 'OFW', hook: 'Alam mo ba?', audience: 'OFW', score: 8 }] }) }) };
    try {
        const res = await worker.fetch(req('/api/team/scan', { bot: 'kael' }), env({ AI }), {});
        const data = await res.json();
        assert.equal(data.ok, true, JSON.stringify(data));
        assert.equal(data.results[0].via, 'rss-qwen');
        assert.ok(data.results[0].added >= 1);
        assert.ok(!calls.some(u => u.includes('generativelanguage')));
    } finally { globalThis.fetch = real; }
});

test('visitor chat uses Flash-Lite and stops at the global daily cap', async () => {
    const e = env({ CHAT_DAILY_AI_LIMIT: '1' });
    const counter = { urls: [] };
    const restore = mockGemini(counter);
    const chat = () => worker.fetch(new Request('https://ai-office.example/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://ai-office.example' },
        body: JSON.stringify({ botId: 'maya', message: 'Kumusta ka?' })
    }), e, { waitUntil: () => {} });
    try {
        let data = await (await chat()).json();
        assert.ok(data.reply);
        assert.ok(counter.urls[0].includes('flash-lite'), counter.urls[0]);
        data = await (await chat()).json();
        assert.equal(data.model, 'daily-cap');
        assert.equal(counter.urls.length, 1); // no second AI call
    } finally { restore(); }
});

test('free-tier constants: FB budget 25, chika cache 30 min, lite tier reserved search', async () => {
    const { readFile } = await import('node:fs/promises');
    const src = await readFile(new URL('../src/worker.js', import.meta.url), 'utf8');
    for (const needle of [
        "dailyLimit(env, 'FB_DAILY_AI_LIMIT', 25)",
        'const CHIKA_CACHE_MS = 30 * 60 * 1000',
        "DEFAULT_GEMINI_LITE_MODEL = 'gemini-2.5-flash-lite'",
        "search ? 'search' : 'lite'",
        "wantSearch ? 'search' : 'lite'",
        "dailyLimit(env, 'CHAT_DAILY_AI_LIMIT', 150)",
        "dailyLimit(env, 'CHAT_DAILY_SEARCH_LIMIT', 5)",
        "fbEnv(env, 'SCAN_GEMINI', 'off')"
    ]) assert.ok(src.includes(needle), 'missing: ' + needle);
    assert.ok(!src.includes('runMayaScriptwriter'), 'Maya scriptwriter removed');
    assert.ok(!src.includes('maya_scriptwriter_cron'), 'cron must not auto-script');
});
