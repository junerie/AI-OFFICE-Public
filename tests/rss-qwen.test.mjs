// Free scan fallback (Sir Junerie, 2026-12-18): when Gemini search fails,
// Luna/Kael/Orin read Philippine news RSS feeds and Qwen on Workers AI picks
// the best headlines. The source link always comes from the feed.
// Run with: npm test   (node --test, no dependencies)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../src/worker.js';

const TEAM_KEY = 'test-team-key-that-is-long-enough-1234';
const PIN = 'test-admin-pin-12345';

class FakeKV {
    constructor() { this.map = new Map(); }
    async get(key, opts) {
        const v = this.map.get(key);
        if (v === undefined) return null;
        return (opts === 'json' || opts?.type === 'json') ? JSON.parse(v) : v;
    }
    async put(key, value) { this.map.set(key, value); }
}

const rfc822 = (msAgo) => new Date(Date.now() - msAgo).toUTCString();
const rss = (items) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Feed</title>${items.map(i => `
<item><title><![CDATA[${i.title}]]></title><link>${i.link}</link><description><![CDATA[<p>${i.desc || ''}</p>]]></description><pubDate>${i.date || rfc822(3600000)}</pubDate></item>`).join('')}
</channel></rss>`;

// Fake network: Gemini fails with quota; RSS feeds answer from `feeds`.
function fakeNet(feeds, calls = []) {
    return async (url) => {
        url = String(url);
        calls.push(url);
        if (url.includes('generativelanguage')) return new Response(JSON.stringify({ error: { message: 'Quota exceeded for metric' } }), { status: 429 });
        if (url in feeds) return new Response(feeds[url], { status: 200, headers: { 'Content-Type': 'application/rss+xml' } });
        return new Response('not found', { status: 404 });
    };
}

function fakeAI(answer, seen = {}) {
    return {
        run: async (model, input) => {
            seen.model = model;
            seen.input = input;
            seen.count = (seen.count || 0) + 1;
            return { choices: [{ message: { role: 'assistant', content: typeof answer === 'function' ? answer(input) : JSON.stringify(answer) } }] };
        }
    };
}

const makeEnv = (extra = {}) => ({ MEMORY: new FakeKV(), TEAM_API_KEY: TEAM_KEY, GEMINI_API_KEY: 'fake-gemini', SCAN_GEMINI: 'on', LIVE_ADMIN_PIN: PIN, ...extra });
const scan = async (env, bot) => (await (await worker.fetch(new Request('https://ai-office.example/api/team/scan', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Team-Key': TEAM_KEY }, body: JSON.stringify({ bot })
}), env, {})).json()).results[0];

const PINOY_ABROAD = 'https://data.gmanetwork.com/gno/rss/pinoyabroad/feed.xml';
const GLOBAL_NATION = 'https://globalnation.inquirer.net/feed';

test('wrangler binds Workers AI as env.AI', async () => {
    const raw = await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
    const json = JSON.parse(raw.replace(/^\s*\/\/.*$/gm, ''));
    assert.deepEqual(json.ai, { binding: 'AI' });
});

test('Gemini quota out: Kael scans from RSS + Qwen, and the link comes from the feed, not the model', async () => {
    const seen = {};
    const env = makeEnv({
        AI: fakeAI({ items: [{ ref: 1, title: 'DMW: walang Pinoy na nasaktan', summary: 'Ayon sa DMW.', why: 'Para sa pamilya ng OFW.', hook: 'Ligtas ba ang OFW sa Riyadh?', audience: 'OFW families', score: 8, sourceUrl: 'https://made-up.example/fake' }] }, seen)
    });
    const realFetch = globalThis.fetch;
    globalThis.fetch = fakeNet({
        [PINOY_ABROAD]: rss([{ title: 'No Filipino casualties reported in Riyadh attacks &amp;rsquo;DMW&amp;rsquo;', link: 'https://www.gmanetwork.com/news/pinoyabroad/1', desc: 'DMW said on Thursday.' }]),
        [GLOBAL_NATION]: rss([
            { title: 'NBA strikes deal with PSG owner', link: 'https://globalnation.inquirer.net/sports-1', desc: 'Basketball news.' },
            { title: 'OWWA opens new office for OFWs in Taiwan', link: 'https://globalnation.inquirer.net/2', desc: 'Old news.', date: rfc822(10 * 86400000) }
        ])
    });
    try {
        const r = await scan(env, 'kael');
        assert.equal(r.added, 1);
        assert.equal(r.via, 'rss-qwen');
        assert.match(r.fallbackWhy, /Gemini 429 Quota exceeded/);
        assert.equal(r.items[0].sourceUrl, 'https://www.gmanetwork.com/news/pinoyabroad/1', 'source from the feed');
        assert.equal(r.items[0].sourceName, 'GMA Pinoy Abroad');
        assert.equal(seen.model, '@cf/qwen/qwen3.8-27b');
        assert.equal(seen.input.chat_template_kwargs.enable_thinking, false);
        const prompt = seen.input.messages[1].content;
        assert.match(prompt, /\[1\] No Filipino casualties reported in Riyadh attacks ’DMW’ \(GMA Pinoy Abroad/, 'entities decoded, numbered');
        assert.ok(!prompt.includes('NBA strikes'), 'off-topic headline filtered out');
        assert.ok(!prompt.includes('OWWA opens new office'), 'headline older than 7 days filtered out');
        const status = (await (await worker.fetch(new Request('https://ai-office.example/api/team/status', { headers: { 'X-Team-Key': TEAM_KEY } }), env, {})).json()).scans;
        assert.equal(status.kael.ok, true);
        assert.equal(status.kael.via, 'rss-qwen');
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('a Qwen pick with an unknown headline number is dropped; with no picks the scan moves on', async () => {
    const env = makeEnv({ AI: fakeAI({ items: [{ ref: 99, title: 'Imbento', summary: 'x', sourceUrl: 'https://made-up.example' }] }) });
    const realFetch = globalThis.fetch;
    globalThis.fetch = fakeNet({ [PINOY_ABROAD]: rss([{ title: 'DMW advisory for OFWs', link: 'https://www.gmanetwork.com/news/pinoyabroad/2' }]) });
    try {
        const r = await scan(env, 'kael');
        assert.equal(r.added, 0);
        assert.match(r.error, /RSS\+Qwen: walang bagong balitang tugma/);
        assert.match(r.error, /Groq: no key/);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('already-queued links are not offered to Qwen again', async () => {
    const seen = {};
    const env = makeEnv({ AI: fakeAI({ items: [] }, seen) });
    await env.MEMORY.put('team_trend_queue_v1', JSON.stringify([{ id: 'q1', botId: 'kael', title: 'Old', summary: 'x', sourceUrl: 'https://www.gmanetwork.com/news/pinoyabroad/3', status: 'new', createdAt: Date.now(), updatedAt: Date.now() }]));
    const realFetch = globalThis.fetch;
    globalThis.fetch = fakeNet({ [PINOY_ABROAD]: rss([{ title: 'DMW advisory for OFWs', link: 'https://www.gmanetwork.com/news/pinoyabroad/3' }]) });
    try {
        const r = await scan(env, 'kael');
        assert.equal(seen.count || 0, 0, 'nothing new: Qwen is not called (no neurons spent)');
        assert.match(r.error, /walang bagong balitang tugma/);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Qwen daily cap and missing AI binding are reported, not hidden', async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = fakeNet({ [PINOY_ABROAD]: rss([{ title: 'DMW advisory for OFWs', link: 'https://www.gmanetwork.com/news/pinoyabroad/4' }]) });
    try {
        const capped = await scan(makeEnv({ AI: fakeAI({ items: [] }), QWEN_DAILY_SCAN_LIMIT: '0' }), 'kael');
        assert.match(capped.error, /QWEN_DAILY_SCAN_LIMIT/);
        const noAi = await scan(makeEnv(), 'kael');
        assert.match(noAi.error, /walang Workers AI binding/);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Gemini still comes first: RSS and Qwen are not touched when Gemini search works', async () => {
    const seen = {};
    const calls = [];
    const env = makeEnv({ AI: fakeAI({ items: [] }, seen) });
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
        calls.push(String(url));
        const payload = { items: [{ title: 'OFW update', summary: 'Bagong DMW advisory.', sourceName: 'DMW', sourceUrl: 'https://example.com/dmw-g', score: 7 }] };
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }), { status: 200 });
    };
    try {
        const r = await scan(env, 'kael');
        assert.equal(r.via, 'gemini');
        assert.equal(r.added, 1);
        assert.equal(seen.count || 0, 0);
        assert.ok(calls.every(u => u.includes('generativelanguage')), 'no RSS fetch');
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('admin dashboard shows which provider answered and the Qwen usage card', async () => {
    const env = makeEnv({ AI: fakeAI({ items: [] }) });
    await env.MEMORY.put('team_scan_status_v1', JSON.stringify({
        kael: { at: new Date().toISOString(), ok: true, trigger: 'cron', added: 1, skipped: 0, reason: null, via: 'rss-qwen', fallbackWhy: 'Gemini 429 Quota exceeded' }
    }));
    const d = await (await worker.fetch(new Request('https://ai-office.example/api/admin/dashboard', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://ai-office.example' }, body: JSON.stringify({ pin: PIN })
    }), env, {})).json();
    const kael = d.bots.find(b => b.id === 'kael');
    assert.equal(kael.state, 'warn');
    assert.match(kael.problem, /RSS \+ Qwen.*Gemini 429/);
    assert.ok(kael.details.some(x => /Sumagot: RSS \+ Qwen/.test(x)));
    const qwen = d.bots.find(b => b.id === 'qwen');
    assert.equal(qwen.state, 'ok');
    assert.equal(d.keys.AI_BINDING, true);
    const noAi = await (await worker.fetch(new Request('https://ai-office.example/api/admin/dashboard', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://ai-office.example' }, body: JSON.stringify({ pin: PIN })
    }), makeEnv(), {})).json();
    assert.equal(noAi.bots.find(b => b.id === 'qwen').state, 'off');
});
