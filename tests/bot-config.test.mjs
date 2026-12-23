// Admin Dashboard > Bot Tasks (Sir Junerie, 2026-12-23): every bot's task is
// configurable from the dashboard. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const PIN = 'test-admin-pin-12345';
const ORIGIN = 'https://ai-office.example';

class FakeKV {
    constructor() { this.map = new Map(); }
    async get(key, opts) {
        const v = this.map.get(key);
        if (v === undefined) return null;
        return (opts === 'json' || opts?.type === 'json') ? JSON.parse(v) : v;
    }
    async put(key, value) { this.map.set(key, value); }
    async delete(key) { this.map.delete(key); }
}

const makeEnv = (extra = {}) => ({
    MEMORY: new FakeKV(), LIVE_ADMIN_PIN: PIN, TEAM_API_KEY: 'test-team-key-that-is-long-enough-1234',
    GROQ_API_KEY: 'secret-groq-value', ...extra
});

const post = (env, path, body) => worker.fetch(new Request(ORIGIN + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'CF-Connecting-IP': '198.51.100.7' },
    body: JSON.stringify(body)
}), env, { waitUntil: () => {} });
const cfg = (env, extra = {}) => post(env, '/api/admin/config', { pin: PIN, ...extra });
const save = (env, botId, config) => cfg(env, { action: 'save', botId, config });
const stored = (env) => JSON.parse(env.MEMORY.map.get('bot_config_v1') || '{"bots":{}}').bots;

// Runs one cron tick and returns once its background work is done.
async function tick(env, iso) {
    const waits = [];
    await worker.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.parse(iso) }, env, { waitUntil: (p) => waits.push(p) });
    await Promise.all(waits);
}
const scanned = (env) => Object.keys(JSON.parse(env.MEMORY.map.get('team_scan_status_v1') || '{}'));

test('config needs the admin PIN and lists every bot with its defaults', async () => {
    const env = makeEnv();
    assert.equal((await post(env, '/api/admin/config', { pin: 'wrong-pin-000000000' })).status, 401);
    const d = await (await cfg(env)).json();
    assert.equal(d.ok, true);
    assert.deepEqual(d.bots.map(b => b.id).sort(), ['byte', 'dex', 'kael', 'luna', 'maya', 'muse', 'nix', 'orin', 'patch', 'zara']);
    const luna = d.bots.find(b => b.id === 'luna');
    assert.equal(luna.values.scanTimes, '09:00, 17:00');
    assert.match(luna.values.scanJob, /MINDANAO/);
    assert.equal(luna.customized, false);
    assert.equal(d.bots.find(b => b.id === 'zara').has.comments, true);
    assert.equal(d.bots.find(b => b.id === 'byte').has.scan, false);
});

test('only changes are stored, bad input is refused, reset restores the default', async () => {
    const env = makeEnv();
    const defaults = (await (await cfg(env)).json()).bots.find(b => b.id === 'luna').values;
    assert.equal((await save(env, 'luna', defaults)).status, 200);
    assert.deepEqual(stored(env), {}, 'saving the defaults stores nothing');

    for (const scanTimes of ['9:05', '25:00', '01:00,02:00,03:00,04:00,05:00']) {
        assert.equal((await save(env, 'luna', { scanTimes })).status, 400, scanTimes);
    }
    assert.equal((await save(env, 'luna', { chatNote: 'x'.repeat(601) })).status, 400);
    assert.equal((await save(env, '__proto__', {})).status, 400);

    const d = await (await save(env, 'luna', { scanTimes: '14:30, 8:00', chatNote: ' Maikli lang. ' })).json();
    assert.equal(d.bot.values.scanTimes, '08:00, 14:30');
    assert.equal(d.bot.values.chatNote, 'Maikli lang.');
    assert.equal(d.bot.customized, true);

    const back = await (await cfg(env, { action: 'reset', botId: 'luna' })).json();
    assert.equal(back.bot.customized, false);
    assert.equal(back.bot.values.scanTimes, '09:00, 17:00');
});

test('the cron follows the saved on/off switch and scan times', async () => {
    // WEB_SEARCH=off: a due scan records its status without calling any AI.
    const off = makeEnv({ WEB_SEARCH: 'off' });
    await save(off, 'luna', { scanEnabled: false });
    await tick(off, '2026-12-23T01:00:00Z'); // 9:00 AM PHT, Luna's default
    assert.deepEqual(scanned(off), []);

    const moved = makeEnv({ WEB_SEARCH: 'off' });
    await save(moved, 'kael', { scanTimes: '14:30' });
    await tick(moved, '2026-12-23T01:15:00Z'); // the old 9:15 AM PHT
    assert.deepEqual(scanned(moved), []);
    await tick(moved, '2026-12-23T06:30:00Z'); // 2:30 PM PHT
    assert.deepEqual(scanned(moved), ['kael']);

    const ny = makeEnv({ WEB_SEARCH: 'off' });
    await save(ny, 'orin', { scanTimes: '12:00' });
    await tick(ny, '2026-12-26T17:00:00Z'); // Saturday noon in New York
    assert.deepEqual(scanned(ny), []);
    await tick(ny, '2026-12-23T17:00:00Z'); // Wednesday noon in New York
    assert.deepEqual(scanned(ny), ['orin']);
});

test('dashboard shows a disabled bot as off and does not report a new schedule as missed', async () => {
    const env = makeEnv();
    await save(env, 'luna', { scanEnabled: false });
    await save(env, 'kael', { scanTimes: '00:00' });
    const d = await (await post(env, '/api/admin/dashboard', { pin: PIN })).json();
    const luna = d.bots.find(b => b.id === 'luna');
    assert.equal(luna.state, 'off');
    assert.equal(luna.nextAt, null);
    const kael = d.bots.find(b => b.id === 'kael');
    assert.equal(kael.state, 'ok');
    assert.match(kael.task, /00:00 PHT/);
    assert.ok(!d.problems.some(p => /^(Luna|Kael):/.test(p)), d.problems.join('\n'));
});

test('custom task text and chat note reach the AI; a disabled report makes no call', async () => {
    const env = makeEnv({ WEB_SEARCH: 'off' });
    const realFetch = globalThis.fetch;
    const sent = [];
    globalThis.fetch = async (url, init) => {
        sent.push(String(init?.body || ''));
        const content = JSON.stringify({ lines: [{ botId: 'dex', text: 'Ok po.' }, { botId: 'maya', text: 'Noted!' }] });
        return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { headers: { 'Content-Type': 'application/json' } });
    };
    try {
        const task = () => worker.fetch(new Request(ORIGIN + '/api/task?bot=dex'), env, { waitUntil: () => {} });
        await save(env, 'dex', { reportJob: 'CUSTOM-JOB-123', chatNote: 'CUSTOM-NOTE-456' });
        assert.equal((await (await task()).json()).scenario.lines.length, 2);
        assert.ok(sent.at(-1).includes('CUSTOM-JOB-123'));

        await post(env, '/api/chat', { botId: 'dex', message: 'Kumusta ka?' });
        assert.ok(sent.at(-1).includes('CUSTOM-NOTE-456'));

        await save(env, 'dex', { reportEnabled: false });
        const before = sent.length;
        assert.equal((await (await task()).json()).scenario, null);
        assert.equal(sent.length, before);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('turning off FB comments stops the comment team', async () => {
    const env = makeEnv({ FB_PAGE_TOKEN: 'token', WEB_SEARCH: 'off' });
    await save(env, 'zara', { fbComments: false });
    const realFetch = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = async () => { calls++; return new Response('{}'); };
    try {
        await tick(env, '2026-12-23T03:00:00Z');
    } finally {
        globalThis.fetch = realFetch;
    }
    assert.equal(calls, 0);
});
