// Instagram comments (@agentic.office): Dex & Zara answer through the
// Instagram API with Instagram Login — webhook + polling fallback, one reply
// per comment, never their own comments. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import worker from '../src/worker.js';

const ORIGIN = 'https://ai-office.example';
const PIN = '4321';
const IG_SECRET = 'ig-app-secret-test';
const ACCOUNT_ID = '17841400000000001';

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

function connectedToken(extra = {}) {
    return JSON.stringify({
        accessToken: 'IGAA-secret-token', issuedAt: Date.now(), expiresAt: Date.now() + 50 * 86400 * 1000,
        scope: 'instagram_business_basic,instagram_business_manage_comments',
        userId: ACCOUNT_ID, appScopedId: '999', username: 'agentic.office', ...extra
    });
}

function makeEnv(extra = {}, { connected = true } = {}) {
    const env = {
        MEMORY: new FakeKV(), LIVE_ADMIN_PIN: PIN, IG_APP_ID: '1234567890', IG_APP_SECRET: IG_SECRET,
        IG_VERIFY_TOKEN: 'verify-me', IG_BOT_MODE: 'auto', GEMINI_FB_API_KEY: 'test-key', ...extra
    };
    if (connected) env.MEMORY.map.set('ig_token_v1', connectedToken());
    return env;
}

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

// Fake Gemini + Instagram Graph. log collects every call.
function fakeFetch(log, { aiReply, comments = [], me = { id: '999', user_id: ACCOUNT_ID, username: 'agentic.office' } } = {}) {
    return async (url, init = {}) => {
        const u = String(url);
        log.push({ url: u, method: init.method || 'GET', body: init.body });
        if (u.includes('generativelanguage.googleapis.com')) {
            return json({ candidates: [{ content: { parts: [{ text: aiReply || JSON.stringify({ action: 'reply', type: 'iba', reply: 'Salamat sa suporta! 😄', reason: 'papuri' }) }] } }] });
        }
        if (u.startsWith('https://api.instagram.com/oauth/access_token')) {
            return json({ access_token: 'short-token', user_id: ACCOUNT_ID, permissions: ['instagram_business_basic', 'instagram_business_manage_comments'] });
        }
        if (u.startsWith('https://graph.instagram.com/access_token')) return json({ access_token: 'IGAA-long-token', token_type: 'bearer', expires_in: 5183944 });
        const p = new URL(u).pathname;
        if (p.endsWith('/me')) return json(me);
        if (p.endsWith('/me/media')) return json({ data: [{ id: '1801', caption: '13th month pay: paano kinocompute', timestamp: new Date().toISOString() }] });
        if (p.endsWith('/1801/comments')) return json({ data: comments });
        if (p.endsWith('/1801')) return json({ id: '1801', caption: 'Post tungkol sa AI office' });
        if (/\/\d+\/replies$/.test(p) && init.method === 'POST') return json({ id: '1799' + log.length });
        throw new Error('unexpected fetch ' + u);
    };
}

async function withFetch(fake, fn) {
    const real = globalThis.fetch;
    globalThis.fetch = fake;
    try { return await fn(); } finally { globalThis.fetch = real; }
}

function sign(raw, secret = IG_SECRET) {
    return 'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex');
}

function webhookBody(value) {
    return JSON.stringify({ object: 'instagram', entry: [{ id: ACCOUNT_ID, time: 1, changes: [{ field: 'comments', value }] }] });
}

async function deliver(env, raw, signature = sign(raw)) {
    const pending = [];
    const res = await worker.fetch(new Request(ORIGIN + '/api/ig/webhook', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': signature }, body: raw
    }), env, { waitUntil: (p) => pending.push(p) });
    await Promise.all(pending);
    return res;
}

function owner(path, body = {}) {
    return new Request(ORIGIN + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'CF-Connecting-IP': '203.0.113.' + Math.floor(Math.random() * 200) },
        body: JSON.stringify({ pin: PIN, ...body })
    });
}

const replies = (log) => log.filter(c => c.method === 'POST' && /\/replies$/.test(new URL(c.url).pathname));

test('webhook verification echoes the challenge only with the right verify token', async () => {
    const env = makeEnv();
    const ok = await worker.fetch(new Request(ORIGIN + '/api/ig/webhook?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=abc123'), env, {});
    assert.equal(ok.status, 200);
    assert.equal(await ok.text(), 'abc123');
    const bad = await worker.fetch(new Request(ORIGIN + '/api/ig/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=abc123'), env, {});
    assert.equal(bad.status, 403);
});

test('webhook with a bad signature is refused and nothing is answered', async () => {
    const env = makeEnv();
    const log = [];
    const raw = webhookBody({ id: '1781', text: 'Ang galing!', from: { id: '555', username: 'follower1' }, media: { id: '1801' } });
    const res = await withFetch(fakeFetch(log), () => deliver(env, raw, sign(raw, 'wrong-secret')));
    assert.equal(res.status, 401);
    assert.equal(log.length, 0);
});

test('new comment via webhook: Dex replies once as @agentic.office, retries are ignored', async () => {
    const env = makeEnv();
    const log = [];
    const raw = webhookBody({ id: '1781', text: 'Ang galing ng video niyo!', from: { id: '555', username: 'follower1' }, media: { id: '1801' } });
    await withFetch(fakeFetch(log), async () => {
        assert.equal((await deliver(env, raw)).status, 200);
        await deliver(env, raw); // Meta retry of the same delivery
    });
    const posted = replies(log);
    assert.equal(posted.length, 1);
    assert.match(new URL(posted[0].url).pathname, /\/1781\/replies$/);
    const params = new URLSearchParams(posted[0].body);
    assert.match(params.get('message'), /— Dex$/);
    const entry = JSON.parse(env.MEMORY.map.get('igbot_log_v1')).at(-1);
    assert.equal(entry.commentId, '1781');
    assert.equal(entry.author, 'follower1');
    assert.equal(entry.status, 'sinagot');
});

test('anti-loop: own account, signed team replies, and thread replies cost no API or AI call', async () => {
    const env = makeEnv();
    const log = [];
    const cases = [
        { id: '1782', text: 'Salamat po! — Dex', from: { id: '777', username: 'someone' }, media: { id: '1801' } },
        { id: '1783', text: 'Opo, tama iyan. — Zara', from: { id: '778', username: 'other' }, media: { id: '1801' } },
        { id: '1784', text: 'Update mamaya ~Muse', from: { id: '779', username: 'x' }, media: { id: '1801' } },
        { id: '1785', text: 'Hello followers', from: { id: ACCOUNT_ID, username: 'agentic.office' }, media: { id: '1801' } },
        { id: '1786', text: 'Hello ulit', from: { id: '1', username: 'Agentic.Office' }, media: { id: '1801' } },
        { id: '1787', text: 'Reply sa thread', from: { id: '555', username: 'follower1' }, media: { id: '1801' }, parent_id: '1781' }
    ];
    await withFetch(fakeFetch(log), async () => {
        for (const v of cases) await deliver(env, webhookBody(v));
    });
    assert.equal(log.length, 0);
});

test('doubted number: Zara gives a step-by-step explanation (Instagram rule in the prompt)', async () => {
    const env = makeEnv();
    const log = [];
    const explanation = 'Ganito ang computation: 1) Halimbawa (assumed) ₱18,000 ang basic pay kada buwan. 2) 12 buwan × ₱18,000 = ₱216,000. 3) ₱216,000 ÷ 12 = ₱18,000 na 13th month pay. Halimbawa lang ang ₱18,000; ang aktwal ay depende sa basic salary mo, ayon sa PD 851.';
    let system = '';
    const base = fakeFetch(log, { aiReply: JSON.stringify({ action: 'reply', type: 'paliwanag', reply: explanation, reason: 'nagduda sa numero' }) });
    const spy = async (url, init) => {
        if (String(url).includes('generativelanguage')) system = JSON.parse(init.body).systemInstruction?.parts?.[0]?.text || '';
        return base(url, init);
    };
    const raw = webhookBody({ id: '1790', text: 'Mali yata yung 18k sa video, paano naging ganun?', from: { id: '556', username: 'doubter' }, media: { id: '1801' } });
    await withFetch(spy, () => deliver(env, raw));
    assert.match(system, /PALIWANAG SA NAGDUDUDA/);
    assert.match(system, /@agentic\.office/);
    const msg = new URLSearchParams(replies(log)[0].body).get('message');
    assert.match(msg, /1\) .*2\) .*3\)/);
    assert.match(msg, /— Zara$/);
});

test('polling fallback (Check ngayon): answers new comments, skips own/answered/hidden, reports ID and author', async () => {
    const env = makeEnv();
    const log = [];
    const now = new Date().toISOString();
    const comments = [
        { id: '1791', text: 'Astig nito!', timestamp: now, username: 'fan1', from: { id: '601', username: 'fan1' } },
        { id: '1792', text: 'Ako rin po', timestamp: now, username: 'fan2', from: { id: '602', username: 'fan2' }, replies: { data: [{ username: 'agentic.office', from: { id: ACCOUNT_ID } }] } },
        { id: '1793', text: 'Our own post comment', timestamp: now, username: 'agentic.office', from: { id: ACCOUNT_ID } },
        { id: '1794', text: 'Nakatago', timestamp: now, username: 'fan3', hidden: true }
    ];
    const res = await withFetch(fakeFetch(log, { comments }), () => worker.fetch(owner('/api/ig/run'), env, {}));
    const d = await res.json();
    assert.equal(d.ok, true);
    assert.equal(d.posted, 1);
    assert.equal(replies(log).length, 1);
    assert.match(d.notes.join('\n'), /#1791 @fan1 .*sinagot ni Dex/);
    assert.match(d.notes.join('\n'), /#1792 .*nasagot na/);
    assert.match(d.notes.join('\n'), /#1793 .*sariling comment/);
    assert.match(d.notes.join('\n'), /#1794 .*naka-hide/);
    // second run: nothing new, no second reply
    await withFetch(fakeFetch(log, { comments }), () => worker.fetch(owner('/api/ig/run'), env, {}));
    assert.equal(replies(log).length, 1);
});

test('review mode drafts instead of posting', async () => {
    const env = makeEnv({ IG_BOT_MODE: 'review' });
    const log = [];
    const raw = webhookBody({ id: '1795', text: 'Nice one!', from: { id: '603', username: 'fan4' }, media: { id: '1801' } });
    await withFetch(fakeFetch(log), () => deliver(env, raw));
    assert.equal(replies(log).length, 0);
    const drafts = JSON.parse(env.MEMORY.map.get('fbbot_drafts_v1'));
    assert.equal(drafts.at(-1).kind, 'ig-comment');
});

test('connect + callback: stores a long-lived token in KV, status never returns it', async () => {
    const env = makeEnv({}, { connected: false });
    const log = [];
    const c = await (await worker.fetch(owner('/api/ig/connect'), env, {})).json();
    assert.equal(c.ok, true);
    const auth = new URL(c.authorizeUrl);
    assert.equal(auth.origin + auth.pathname, 'https://www.instagram.com/oauth/authorize');
    assert.equal(auth.searchParams.get('scope'), 'instagram_business_basic,instagram_business_manage_comments');
    const state = auth.searchParams.get('state');
    const cb = await withFetch(fakeFetch(log), () => worker.fetch(new Request(ORIGIN + `/api/ig/callback?code=abc%23_&state=${state}`), env, {}));
    assert.equal(cb.status, 200);
    const stored = JSON.parse(env.MEMORY.map.get('ig_token_v1'));
    assert.equal(stored.accessToken, 'IGAA-long-token');
    assert.equal(stored.username, 'agentic.office');
    assert.equal(new URLSearchParams(log[0].body).get('code'), 'abc');
    const status = await (await worker.fetch(owner('/api/ig/status'), env, {})).text();
    assert.match(status, /"connected":true/);
    assert.doesNotMatch(status, /IGAA|short-token/);
    // state is one-time
    const again = await withFetch(fakeFetch(log), () => worker.fetch(new Request(ORIGIN + `/api/ig/callback?code=abc&state=${state}`), env, {}));
    assert.equal(again.status, 400);
});

test('callback refuses an account other than @agentic.office', async () => {
    const env = makeEnv({}, { connected: false });
    const c = await (await worker.fetch(owner('/api/ig/connect'), env, {})).json();
    const state = new URL(c.authorizeUrl).searchParams.get('state');
    const res = await withFetch(fakeFetch([], { me: { id: '1', user_id: '2', username: 'personal.account' } }),
        () => worker.fetch(new Request(ORIGIN + `/api/ig/callback?code=abc&state=${state}`), env, {}));
    assert.equal(res.status, 400);
    assert.equal(env.MEMORY.map.get('ig_token_v1'), undefined);
});

test('owner routes need the PIN', async () => {
    const env = makeEnv();
    const res = await worker.fetch(owner('/api/ig/status', { pin: '0000' }), env, {});
    assert.equal(res.status, 401);
});

test('cron: not connected = quiet no-op; connected = polls after the FB team', async () => {
    const idle = makeEnv({}, { connected: false });
    let waited;
    await worker.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.parse('2026-12-21T03:07:00Z') }, idle, { waitUntil: (p) => { waited = p; } });
    await waited;
    assert.equal(idle.MEMORY.map.get('igbot_log_v1'), undefined);

    const env = makeEnv();
    const log = [];
    const comments = [{ id: '1796', text: 'Galing!', timestamp: new Date().toISOString(), username: 'fan5', from: { id: '604' } }];
    await withFetch(fakeFetch(log, { comments }), async () => {
        const pending = [];
        await worker.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.parse('2026-12-21T03:07:00Z') }, env, { waitUntil: (p) => pending.push(p) });
        await Promise.all(pending);
    });
    assert.equal(replies(log).length, 1);
});

// ---- Facebook-login mode (IG_LOGIN=facebook): FB Page token, graph.facebook.com ----
const FB_SECRET = 'fb-app-secret-test';

function fbModeEnv(extra = {}) {
    return {
        MEMORY: new FakeKV(), LIVE_ADMIN_PIN: PIN, IG_LOGIN: 'facebook', FB_PAGE_TOKEN: 'EAAG-page-token',
        FB_APP_SECRET: FB_SECRET, FB_VERIFY_TOKEN: 'fb-verify', IG_BOT_MODE: 'auto', GEMINI_FB_API_KEY: 'test-key', ...extra
    };
}

function fakeFacebookGraph(log, { comments = [], linked = true } = {}) {
    return async (url, init = {}) => {
        const u = String(url);
        log.push({ url: u, method: init.method || 'GET', body: init.body });
        if (u.includes('generativelanguage.googleapis.com')) {
            return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ action: 'reply', type: 'iba', reply: 'Salamat po!', reason: 'papuri' }) }] } }] });
        }
        assert.ok(u.startsWith('https://graph.facebook.com/'), 'Facebook-login mode must use graph.facebook.com: ' + u);
        const p = new URL(u).pathname;
        if (p.endsWith('/me')) return json(linked ? { id: 'page1', instagram_business_account: { id: ACCOUNT_ID, username: 'agentic.office' } } : { id: 'page1' });
        if (p.endsWith(`/${ACCOUNT_ID}/media`)) return json({ data: [{ id: '1801', caption: 'Post', timestamp: new Date().toISOString() }] });
        if (p.endsWith('/1801/comments')) return json({ data: comments });
        if (p.endsWith('/1801')) return json({ id: '1801', caption: 'Post' });
        if (/\/\d+\/replies$/.test(p) && init.method === 'POST') return json({ id: '1799' + log.length });
        throw new Error('unexpected fetch ' + u);
    };
}

test('Facebook login: poll uses the Page token and the linked IG account', async () => {
    const env = fbModeEnv();
    const log = [];
    const comments = [{ id: '1801001', text: 'Ganda!', timestamp: new Date().toISOString(), username: 'fan9', from: { id: '909', username: 'fan9' } }];
    const d = await withFetch(fakeFacebookGraph(log, { comments }), async () => (await worker.fetch(owner('/api/ig/run'), env, {})).json());
    assert.equal(d.ok, true);
    assert.equal(d.posted, 1);
    assert.equal(d.account, '@agentic.office');
    assert.match(new URLSearchParams(replies(log)[0].body).get('message'), /— Dex$/);
});

test('Facebook login: webhook is checked with FB_APP_SECRET and FB_VERIFY_TOKEN', async () => {
    const env = fbModeEnv();
    const verify = await worker.fetch(new Request(ORIGIN + '/api/ig/webhook?hub.mode=subscribe&hub.verify_token=fb-verify&hub.challenge=xyz'), env, {});
    assert.equal(await verify.text(), 'xyz');
    const log = [];
    const raw = webhookBody({ id: '1801002', text: 'Salamat sa info', from: { id: '910', username: 'fan10' }, media: { id: '1801' } });
    await withFetch(fakeFacebookGraph(log), async () => {
        assert.equal((await deliver(env, raw, sign(raw, IG_SECRET))).status, 401); // Instagram secret is not the one here
        assert.equal((await deliver(env, raw, sign(raw, FB_SECRET))).status, 200);
    });
    assert.equal(replies(log).length, 1);
});

test('Facebook login: status explains when no IG account is linked to the Page; no Connect step', async () => {
    const env = fbModeEnv();
    const s = await withFetch(fakeFacebookGraph([], { linked: false }), async () => (await worker.fetch(owner('/api/ig/status'), env, {})).json());
    assert.equal(s.login, 'facebook');
    assert.equal(s.connected, false);
    assert.match(s.problem, /Walang Instagram account na naka-link/);
    assert.doesNotMatch(JSON.stringify(s), /EAAG/);
    const c = await worker.fetch(owner('/api/ig/connect'), env, {});
    assert.equal(c.status, 409);
});
