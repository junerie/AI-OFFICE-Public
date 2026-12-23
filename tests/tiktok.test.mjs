// TikTok draft upload: Muse sends the finished video to Sir Junerie's TikTok
// inbox as a draft; he taps Post in the app. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const TEAM_KEY = 'test-team-key-that-is-long-enough-1234';
const ORIGIN = 'https://ai-office.example';

class FakeKV {
    constructor() { this.map = new Map(); }
    async get(key, opts) {
        const v = this.map.get(key);
        if (v === undefined) return null;
        return opts?.type === 'json' ? JSON.parse(v) : v;
    }
    async put(key, value) { this.map.set(key, value); }
    async delete(key) { this.map.delete(key); }
}

const makeEnv = (extra = {}) => ({
    MEMORY: new FakeKV(), TEAM_API_KEY: TEAM_KEY,
    TIKTOK_CLIENT_KEY: 'client-key-123', TIKTOK_CLIENT_SECRET: 'client-secret-456', ...extra
});

function req(path, { method = 'GET', body, headers = {}, key = TEAM_KEY } = {}) {
    const h = { ...headers };
    if (key) h['X-Team-Key'] = key;
    if (body !== undefined && !h['Content-Type']) h['Content-Type'] = 'application/json';
    return new Request(ORIGIN + path, { method, headers: h, body: body === undefined ? undefined : (typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body)) });
}

// Fake TikTok: token, inbox init, upload PUT, and status fetch.
function fakeTikTok(log, { scope = 'user.info.basic,video.upload' } = {}) {
    return async (url, init = {}) => {
        const u = String(url);
        log.push({ url: u, method: init.method, headers: init.headers, body: init.body });
        const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
        if (u === 'https://open.tiktokapis.com/v2/oauth/token/') {
            const p = new URLSearchParams(init.body);
            const n = log.filter(c => c.url === u).length;
            return json({ access_token: 'act.secret-access-' + n + '-' + p.get('grant_type'), refresh_token: 'rft.secret-refresh', expires_in: 86400, refresh_expires_in: 31536000, open_id: 'open-1', scope, token_type: 'Bearer' });
        }
        if (u === 'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/') {
            return json({ data: { publish_id: 'v_inbox_file~v2.123', upload_url: 'https://open-upload.tiktokapis.com/video/?upload_id=1&upload_token=x' }, error: { code: 'ok', message: '' } });
        }
        if (u.startsWith('https://open-upload.tiktokapis.com/')) return new Response(null, { status: 201 });
        if (u === 'https://open.tiktokapis.com/v2/post/publish/status/fetch/') {
            return json({ data: { status: 'SEND_TO_USER_INBOX' }, error: { code: 'ok', message: '' } });
        }
        throw new Error('unexpected fetch ' + u);
    };
}

async function withFetch(fake, fn) {
    const real = globalThis.fetch;
    globalThis.fetch = fake;
    try { return await fn(); } finally { globalThis.fetch = real; }
}

async function connect(env, log) {
    const res = await worker.fetch(req('/api/team/tiktok/connect', { method: 'POST' }), env, {});
    const data = await res.json();
    const auth = new URL(data.authorizeUrl);
    const state = auth.searchParams.get('state');
    const cb = await worker.fetch(new Request(`${ORIGIN}/api/tiktok/callback?code=abc&state=${state}`), env, {});
    return { data, auth, state, cb };
}

async function addItem(env, status) {
    const res = await worker.fetch(req('/api/team/queue', { method: 'POST', body: { botId: 'orin', items: [{ title: 'Ginto ' + status, summary: 'Tumaas ang ginto ngayong linggo.', sourceName: 'Example', sourceUrl: 'https://example.com/gold-' + status }] } }), env, {});
    const id = (await res.json()).items[0].id;
    if (status !== 'new') await worker.fetch(req('/api/team/queue/update', { method: 'POST', body: { id, status } }), env, {});
    return id;
}

test('TikTok routes need the team key and the TikTok app keys', async () => {
    assert.equal((await worker.fetch(req('/api/team/tiktok/status', { key: null }), makeEnv(), {})).status, 401);
    const res = await worker.fetch(req('/api/team/tiktok/status'), makeEnv({ TIKTOK_CLIENT_KEY: '' }), {});
    assert.equal(res.status, 503);
    assert.equal((await res.json()).code, 'TIKTOK_NOT_CONFIGURED');
});

test('connect: one-time state, draft-only scope, tokens stored but never returned', async () => {
    const env = makeEnv();
    const log = [];
    await withFetch(fakeTikTok(log), async () => {
        const { auth, state, cb } = await connect(env, log);
        assert.equal(auth.origin + auth.pathname, 'https://www.tiktok.com/v2/auth/authorize/');
        assert.equal(auth.searchParams.get('client_key'), 'client-key-123');
        assert.equal(auth.searchParams.get('scope'), 'user.info.basic,video.upload', 'no direct-post scope');
        assert.equal(auth.searchParams.get('redirect_uri'), ORIGIN + '/api/tiktok/callback');
        assert.equal(cb.status, 200);
        const html = await cb.text();
        assert.match(html, /TikTok connected/);
        assert.match(html, /sent to your TikTok inbox as drafts; you review them and tap Post yourself/);
        assert.match(html, /<html lang="en">/);
        assert.ok(!html.includes('secret'), 'no token in the page');

        const tokenCall = log.find(c => c.url.endsWith('/v2/oauth/token/'));
        const p = new URLSearchParams(tokenCall.body);
        assert.equal(p.get('grant_type'), 'authorization_code');
        assert.equal(p.get('code'), 'abc');
        assert.equal(p.get('redirect_uri'), ORIGIN + '/api/tiktok/callback');

        // state is one-time
        const again = await worker.fetch(new Request(`${ORIGIN}/api/tiktok/callback?code=abc&state=${state}`), env, {});
        assert.equal(again.status, 400);
        // unknown state
        assert.equal((await worker.fetch(new Request(`${ORIGIN}/api/tiktok/callback?code=abc&state=${'0'.repeat(32)}`), env, {})).status, 400);

        const status = await worker.fetch(req('/api/team/tiktok/status'), env, {});
        const text = await status.text();
        assert.equal(JSON.parse(text).connected, true);
        assert.ok(!text.includes('secret'), 'status never shows tokens');
    });
});

test('connect without video.upload permission is refused', async () => {
    const env = makeEnv();
    await withFetch(fakeTikTok([], { scope: 'user.info.basic' }), async () => {
        const { cb } = await connect(env);
        assert.equal(cb.status, 400);
        assert.match(await cb.text(), /video\.upload/);
    });
});

test('upload: only chosen finds, sent as one-chunk draft to the inbox, once', async () => {
    const env = makeEnv();
    const log = [];
    await withFetch(fakeTikTok(log), async () => {
        // not connected yet
        let res = await worker.fetch(req('/api/team/tiktok/upload', { method: 'POST', body: new Uint8Array(10), headers: { 'Content-Type': 'video/mp4' } }), env, {});
        assert.equal(res.status, 409);
        assert.equal((await res.json()).code, 'TIKTOK_NOT_CONNECTED');

        await connect(env, log);
        const newId = await addItem(env, 'new');
        const chosenId = await addItem(env, 'video_made');
        const video = new Uint8Array(1024).fill(7);

        res = await worker.fetch(req('/api/team/tiktok/upload?id=' + chosenId, { method: 'POST', body: '{}' }), env, {});
        assert.equal(res.status, 415, 'must be video bytes');

        res = await worker.fetch(req('/api/team/tiktok/upload?id=' + newId, { method: 'POST', body: video, headers: { 'Content-Type': 'video/mp4' } }), env, {});
        assert.equal(res.status, 409);
        assert.equal((await res.json()).code, 'NOT_CHOSEN', 'choice gate');

        res = await worker.fetch(req('/api/team/tiktok/upload?id=' + chosenId, { method: 'POST', body: video, headers: { 'Content-Type': 'video/mp4' } }), env, {});
        const data = await res.json();
        assert.equal(res.status, 200, JSON.stringify(data));
        assert.equal(data.publishId, 'v_inbox_file~v2.123');

        const initCall = log.find(c => c.url.endsWith('/inbox/video/init/'));
        assert.match(initCall.headers.Authorization, /^Bearer act\.secret-access-/);
        assert.deepEqual(JSON.parse(initCall.body).source_info, { source: 'FILE_UPLOAD', video_size: 1024, chunk_size: 1024, total_chunk_count: 1 });
        const put = log.find(c => c.url.startsWith('https://open-upload.tiktokapis.com/'));
        assert.equal(put.method, 'PUT');
        assert.equal(put.headers['Content-Range'], 'bytes 0-1023/1024');
        assert.equal(put.headers['Content-Type'], 'video/mp4');
        assert.ok(!log.some(c => c.url.includes('/publish/video/init/')), 'never direct-posts');

        const q = await (await worker.fetch(req('/api/team/queue?limit=50'), env, {})).json();
        assert.equal(q.items.find(i => i.id === chosenId).tiktokPublishId, 'v_inbox_file~v2.123');

        res = await worker.fetch(req('/api/team/tiktok/upload?id=' + chosenId, { method: 'POST', body: video, headers: { 'Content-Type': 'video/mp4' } }), env, {});
        assert.equal((await res.json()).code, 'ALREADY_UPLOADED');

        res = await worker.fetch(req('/api/team/tiktok/status?publish_id=v_inbox_file~v2.123'), env, {});
        assert.equal((await res.json()).status, 'SEND_TO_USER_INBOX');
    });
});

test('expired access token is refreshed; daily draft cap holds', async () => {
    const env = makeEnv({ TIKTOK_DAILY_UPLOAD_LIMIT: '1' });
    const log = [];
    await withFetch(fakeTikTok(log), async () => {
        await connect(env, log);
        const token = JSON.parse(env.MEMORY.map.get('tiktok_token_v1'));
        token.expiresAt = Date.now() - 1000;
        env.MEMORY.map.set('tiktok_token_v1', JSON.stringify(token));

        const video = new Uint8Array(64);
        let res = await worker.fetch(req('/api/team/tiktok/upload', { method: 'POST', body: video, headers: { 'Content-Type': 'video/mp4' } }), env, {});
        assert.equal(res.status, 200);
        const refresh = log.filter(c => c.url.endsWith('/v2/oauth/token/')).map(c => new URLSearchParams(c.body).get('grant_type'));
        assert.deepEqual(refresh, ['authorization_code', 'refresh_token']);
        const init = log.find(c => c.url.endsWith('/inbox/video/init/'));
        assert.match(init.headers.Authorization, /refresh_token$/, 'used the refreshed token');

        res = await worker.fetch(req('/api/team/tiktok/upload', { method: 'POST', body: video, headers: { 'Content-Type': 'video/mp4' } }), env, {});
        assert.equal(res.status, 429);
    });
});
