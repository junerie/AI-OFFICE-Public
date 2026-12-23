// Admin Dashboard > Bots (Sir Junerie, 2026-12-23): rename, recolor, hide, and
// add bots (15 at most). Run with: npm test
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
const makeEnv = () => ({ MEMORY: new FakeKV(), LIVE_ADMIN_PIN: PIN, GROQ_API_KEY: 'secret-groq-value', WEB_SEARCH: 'off' });
const post = (env, path, body) => worker.fetch(new Request(ORIGIN + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'CF-Connecting-IP': '198.51.100.9' },
    body: JSON.stringify(body)
}), env, { waitUntil: () => {} });
const admin = async (env, extra = {}) => (await post(env, '/api/admin/bots', { pin: PIN, ...extra })).json();
const publicBots = async (env) => (await worker.fetch(new Request(ORIGIN + '/api/bots'), env, {})).json();
const NEW_BOT = { name: 'Ana', color: '#112233', role: 'Tindera', emoji: '🛒', about: 'SECRET-ABOUT-789' };

test('admin needs the PIN; the public list has no chat instructions', async () => {
    const env = makeEnv();
    assert.equal((await post(env, '/api/admin/bots', { pin: 'wrong-pin-000000000' })).status, 401);
    assert.equal((await admin(env)).bots.length, 11);
    await admin(env, { action: 'add', bot: NEW_BOT });
    const d = await publicBots(env);
    assert.equal(d.bots.length, 12);
    assert.equal(d.max, 15);
    assert.ok(!JSON.stringify(d).includes('SECRET-ABOUT-789'));
});

test('rename, color and hide are saved; bad or duplicate names are refused', async () => {
    const env = makeEnv();
    for (const name of ['', '<b>x</b>', 'Kael', 'x'.repeat(21)]) {
        assert.equal((await admin(env, { action: 'save', botId: 'maya', bot: { name, color: '#000000' } })).ok, false, name);
    }
    assert.equal((await admin(env, { action: 'save', botId: 'maya', bot: { name: 'Mia', color: 'red' } })).ok, false);
    await admin(env, { action: 'save', botId: 'maya', bot: { name: 'Mia', color: '#AABBCC', hidden: true } });
    const mia = (await publicBots(env)).bots.find(b => b.id === 'maya');
    assert.deepEqual([mia.name, mia.color, mia.hidden], ['Mia', '#aabbcc', true]);
});

test('up to 15 bots; only added bots can be removed', async () => {
    const env = makeEnv();
    for (const name of ['A1', 'A2', 'A3', 'A4']) assert.equal((await admin(env, { action: 'add', bot: { ...NEW_BOT, name } })).ok, true, name);
    assert.match((await admin(env, { action: 'add', bot: { ...NEW_BOT, name: 'A5' } })).error, /15/);
    assert.equal((await admin(env, { action: 'remove', botId: 'maya' })).ok, false);
    const id = (await admin(env)).bots.find(b => b.name === 'A1').id;
    assert.equal((await admin(env, { action: 'remove', botId: id })).bots.length, 14);
});

test('added and renamed bots chat with their own name and instructions', async () => {
    const env = makeEnv();
    const added = (await admin(env, { action: 'add', bot: NEW_BOT })).bots.at(-1);
    await admin(env, { action: 'save', botId: 'dex', bot: { name: 'Dax', color: '#fb923c' } });
    const realFetch = globalThis.fetch;
    const sent = [];
    globalThis.fetch = async (url, init) => {
        sent.push(String(init?.body || ''));
        return new Response(JSON.stringify({ choices: [{ message: { content: 'Opo!' } }] }), { headers: { 'Content-Type': 'application/json' } });
    };
    try {
        assert.equal((await post(env, '/api/chat', { botId: added.id, message: 'Kumusta?' })).status, 200);
        assert.ok(sent.at(-1).includes('SECRET-ABOUT-789') && sent.at(-1).includes('Ikaw si Ana'));
        assert.equal((await post(env, '/api/chat', { botId: 'dex', message: 'Kumusta?' })).status, 200);
        assert.ok(sent.at(-1).includes('Ang pangalan mo ngayon ay Dax'));
        assert.equal((await post(env, '/api/chat', { botId: 'constructor', message: 'Hi' })).status, 400);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('a hidden bot gives no office task report', async () => {
    const env = makeEnv();
    await admin(env, { action: 'save', botId: 'orin', bot: { name: 'Orin', color: '#34d399', hidden: true } });
    const res = await worker.fetch(new Request(ORIGIN + '/api/task?bot=orin'), env, { waitUntil: () => {} });
    assert.equal((await res.json()).scenario, null);
});
