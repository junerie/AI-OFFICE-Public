// Why Kael/Orin finds went missing (2026-12-16) and the guards against it:
// the Workers Free plan allows 5 cron triggers per ACCOUNT; with 7, wrangler
// uploaded the code but the schedule update failed (code 10072), so Orin's
// times were never registered. Now one cron runs everything; every scan time
// must reach the right bot; Kael/Orin finds land as "new"; scan failures are
// recorded instead of only logged.
// Run with: npm test   (node --test, no dependencies)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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

const makeEnv = (extra = {}) => ({ MEMORY: new FakeKV(), TEAM_API_KEY: TEAM_KEY, GEMINI_API_KEY: 'fake-gemini', SCAN_GEMINI: 'on', ...extra });
const req = (path, { method = 'GET', body } = {}) => new Request('https://ai-office.example' + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Team-Key': TEAM_KEY },
    body: body === undefined ? undefined : JSON.stringify(body)
});

async function configuredCrons() {
    const raw = await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
    // strip // comments (none of our strings contain //)
    const json = JSON.parse(raw.replace(/^\s*\/\/.*$/gm, ''));
    return json.triggers.crons;
}

// Minimal matcher for the cron forms we use: N, */N, a,b, *, and MON-FRI.
const DOW = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };
function fieldMatches(field, value) {
    if (field === '*') return true;
    if (field.startsWith('*/')) return value % Number(field.slice(2)) === 0;
    return field.split(',').some(part => {
        const [a, b] = part.split('-');
        const n = (x) => (x in DOW ? DOW[x] : Number(x));
        return b === undefined ? n(a) === value : value >= n(a) && value <= n(b);
    });
}
function cronMatches(cron, d) {
    const [min, hour, dom, mon, dow] = cron.split(/\s+/);
    assert.equal(dom, '*'); assert.equal(mon, '*');
    assert.ok(!/^\d/.test(dow) || dow === '*', 'name weekdays (MON-FRI): numeric day-of-week is ambiguous on Cloudflare: ' + cron);
    return fieldMatches(min, d.getUTCMinutes()) && fieldMatches(hour, d.getUTCHours()) && fieldMatches(dow, d.getUTCDay());
}

// Fake Gemini: answers one find for whichever bot is scanning.
function fakeGemini(log) {
    return async (url, init) => {
        const body = JSON.parse(init.body);
        const text = body.contents.map(c => c.parts[0].text).join(' ');
        const bot = (text.match(/You are (Luna|Kael|Orin)\b/) || [])[1];
        assert.ok(bot, 'scan prompt names the bot');
        assert.ok(body.tools?.[0]?.google_search, 'scans must use Google Search grounding');
        log.push(bot.toLowerCase());
        const n = log.length;
        const payload = { items: [{ title: `${bot} find ${n}`, summary: 'Totoong balita na may petsa at source.', why: 'Mahalaga sa OFW.', hook: 'Alam mo ba?', audience: 'OFW', sourceName: 'Example', sourceUrl: `https://example.com/${bot.toLowerCase()}-${n}`, score: 8 }] };
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }), { status: 200 });
    };
}

test('one cron trigger only (Free plan: 5 per account, shared with other Workers)', async () => {
    assert.deepEqual(await configuredCrons(), ['*/15 * * * *']);
});

test('legacy per-hour scan crons, if still registered, do not scan twice', async () => {
    const env = makeEnv();
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => { throw new Error('legacy cron must not call AI'); };
    try {
        for (const [cron, iso] of [['0 1 * * *', '2026-12-16T01:00:00Z'], ['0 9 * * *', '2026-12-16T09:00:00Z'], ['0 14 * * 1-5', '2026-12-16T14:00:00Z']]) {
            let waited = null;
            await worker.scheduled({ cron, scheduledTime: Date.parse(iso) }, env, { waitUntil: (p) => { waited = p; } });
            assert.equal(waited, null, cron + ' is ignored');
        }
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('every configured scan time reaches the right bot (EST, EDT, DST switch weeks, weekends)', async () => {
    const crons = await configuredCrons();
    const realFetch = globalThis.fetch;
    const log = [];
    globalThis.fetch = fakeGemini(log);
    // Expected scans per UTC day, as "HH:MM bot".
    const expected = (day) => {
        const out = ['01:00 luna', '01:15 kael', '09:00 luna', '09:15 kael'];
        const wd = new Date(day + 'T12:00:00Z').getUTCDay();
        if (wd >= 1 && wd <= 5) {
            // ET offset that day: EDT = UTC-4, EST = UTC-5
            const et = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'short' })
                .formatToParts(new Date(day + 'T14:00:00Z')).find(p => p.type === 'timeZoneName').value;
            const off = et === 'EDT' ? 4 : 5;
            out.push(`${String(9 + off).padStart(2, '0')}:00 orin`, `${String(16 + off).padStart(2, '0')}:30 orin`);
        }
        return out.sort();
    };
    try {
        const days = [
            '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', // EST week + weekend
            '2026-07-13', '2026-07-17', '2026-07-18',                                                         // EDT
            '2026-03-09', '2026-11-02'                                                                        // Mondays after DST starts / ends
        ];
        for (const day of days) {
            const env = makeEnv();
            const got = [];
            for (let m = 0; m < 1440; m++) {
                const d = new Date(Date.parse(day + 'T00:00:00Z') + m * 60000);
                for (const cron of crons) {
                    if (!cronMatches(cron, d)) continue;
                    const before = log.length;
                    const waits = [];
                    await worker.scheduled({ cron, scheduledTime: d.getTime() }, env, { waitUntil: (p) => { waits.push(p); } });
                    await Promise.all(waits);
                    for (const bot of log.slice(before)) got.push(d.toISOString().slice(11, 16) + ' ' + bot);
                }
            }
            assert.deepEqual(got.sort(), expected(day), 'scans on ' + day);
        }
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Kael and Orin cron finds land in the queue as new, with their own botId and source', async () => {
    const env = makeEnv();
    const realFetch = globalThis.fetch;
    globalThis.fetch = fakeGemini([]);
    try {
        const run = async (iso) => {
            const waits = [];
            await worker.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.parse(iso) }, env, { waitUntil: (p) => { waits.push(p); } });
            await Promise.all(waits);
        };
        await run('2026-12-16T09:00:00Z'); // 17:00 PHT: Luna
        await run('2026-12-16T09:15:00Z'); // 17:15 PHT: Kael
        await run('2026-12-16T14:00:00Z'); // 09:00 EST: Orin
        const data = await (await worker.fetch(req('/api/team/queue?status=new&limit=50'), env, {})).json();
        const byBot = Object.fromEntries(data.items.map(i => [i.botId, i]));
        for (const bot of ['luna', 'kael', 'orin']) {
            assert.ok(byBot[bot], bot + ' find queued');
            assert.equal(byBot[bot].status, 'new');
            assert.match(byBot[bot].sourceUrl, new RegExp('^https://example\\.com/' + bot + '-'));
        }
        const status = await (await worker.fetch(req('/api/team/status'), env, {})).json();
        for (const bot of ['luna', 'kael', 'orin']) {
            assert.equal(status.scans[bot].ok, true);
            assert.equal(status.scans[bot].added, 1);
        }
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('scan quota: no ungrounded Gemini retries; a failed scan is recorded and the next bot still runs', async () => {
    const env = makeEnv();
    const realFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, init) => {
        const body = JSON.parse(init.body);
        const text = body.contents.map(c => c.parts[0].text).join(' ');
        const bot = (text.match(/You are (Luna|Kael)\b/) || [])[1];
        calls.push({ bot, search: Boolean(body.tools) });
        if (bot === 'Luna') return new Response(JSON.stringify({ error: { message: 'Resource exhausted' } }), { status: 429 });
        const payload = { items: [{ title: 'OFW update', summary: 'Bagong DMW advisory.', sourceName: 'DMW', sourceUrl: 'https://example.com/dmw', score: 7 }] };
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }), { status: 200 });
    };
    try {
        for (const iso of ['2026-12-16T01:00:00Z', '2026-12-16T01:15:00Z']) { // Luna, then Kael
            const waits = [];
            await worker.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.parse(iso) }, env, { waitUntil: (p) => { waits.push(p); } });
            await Promise.all(waits);
        }
        assert.ok(calls.every(c => c.search), 'every scan call is search-grounded (no wasted no-search retries)');
        assert.equal(calls.filter(c => c.bot === 'Luna').length, 2, 'Luna: primary + fallback model, search only');
        const status = (await (await worker.fetch(req('/api/team/status'), env, {})).json()).scans;
        assert.equal(status.luna.ok, false);
        assert.match(status.luna.error, /No searched answer/);
        assert.match(status.luna.error, /Gemini 429 Resource exhausted/, 'the error says why');
        assert.equal(status.kael.ok, true, 'Kael still scans after Luna fails');
        assert.equal(status.kael.added, 1);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('a scan whose finds are all dropped says why', async () => {
    const env = makeEnv();
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => {
        const payload = { items: [{ title: 'Walang link', summary: 'Ginto tumaas.', sourceUrl: 'not a url' }] };
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }), { status: 200 });
    };
    try {
        const data = await (await worker.fetch(req('/api/team/scan', { method: 'POST', body: { bot: 'orin' } }), env, {})).json();
        assert.equal(data.results[0].added, 0);
        assert.equal(data.results[0].reason, 'all_finds_dropped');
        const status = (await (await worker.fetch(req('/api/team/status'), env, {})).json()).scans;
        assert.equal(status.orin.reason, 'all_finds_dropped');
    } finally {
        globalThis.fetch = realFetch;
    }
});

// 2026-12-18 status: Luna and Kael "No searched answer from AI providers"
// (Kael 0.45 s after Luna), Orin "The operation was aborted due to timeout".
test('Kael scans in his own cron run, 15 minutes after Luna', async () => {
    const realFetch = globalThis.fetch;
    const log = [];
    globalThis.fetch = fakeGemini(log);
    try {
        for (const [iso, bots] of [['2026-12-16T01:00:00Z', ['luna']], ['2026-12-16T01:15:00Z', ['kael']],
                                   ['2026-12-16T09:00:00Z', ['luna']], ['2026-12-16T09:15:00Z', ['kael']]]) {
            log.length = 0;
            const waits = [];
            await worker.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.parse(iso) }, makeEnv(), { waitUntil: (p) => { waits.push(p); } });
            await Promise.all(waits);
            assert.deepEqual(log, bots, iso);
        }
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('a Groq timeout is recorded with both providers\' reasons, not thrown as a bare abort', async () => {
    const env = makeEnv({ GROQ_API_KEY: 'fake-groq' });
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
        if (String(url).includes('generativelanguage')) return new Response(JSON.stringify({ error: { message: 'Quota exceeded for metric' } }), { status: 429 });
        const e = new Error('The operation was aborted due to timeout'); e.name = 'TimeoutError'; throw e;
    };
    try {
        const out = await (await worker.fetch(req('/api/team/scan', { method: 'POST', body: { bot: 'orin' } }), env, {})).json();
        assert.match(out.results[0].error, /^No searched answer from AI providers\. Gemini 429 Quota exceeded/);
        assert.match(out.results[0].error, /Groq timeout 60s/);
        const status = (await (await worker.fetch(req('/api/team/status'), env, {})).json()).scans;
        assert.equal(status.orin.ok, false);
        assert.match(status.orin.error, /Gemini 429 .*\| Groq timeout 60s/);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('Groq per-minute 429: waits as asked and retries once', async () => {
    const env = makeEnv({ GEMINI_API_KEY: '', GROQ_API_KEY: 'fake-groq' });
    const realFetch = globalThis.fetch;
    let groqCalls = 0;
    globalThis.fetch = async () => {
        groqCalls++;
        if (groqCalls === 1) return new Response(JSON.stringify({ error: { message: 'Rate limit reached for model. Please try again in 0.2s.' } }), { status: 429 });
        const payload = { items: [{ title: 'OFW update', summary: 'Bagong DMW advisory.', sourceName: 'DMW', sourceUrl: 'https://example.com/dmw-retry', score: 7 }] };
        return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) } }] }), { status: 200 });
    };
    try {
        const out = await (await worker.fetch(req('/api/team/scan', { method: 'POST', body: { bot: 'kael' } }), env, {})).json();
        assert.equal(groqCalls, 2);
        assert.equal(out.results[0].added, 1);
    } finally {
        globalThis.fetch = realFetch;
    }
});
