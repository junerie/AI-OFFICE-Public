# 🏢 AI Agent Office HQ

> **Public source code** ng AI Office ng [Agentic Office](https://www.facebook.com/profile.php?id=61597202523057) — ang virtual office ng AI bots ni Junerie. Live demo: https://ai-office.junerie.workers.dev
>
> Para patakbuhin ang sarili mong copy, kailangan mo ng sarili mong API keys at accounts (Cloudflare Workers + KV, Gemini/Groq, atbp.). Naka-set up ito sa **Free Tier** ng mga serbisyong nabanggit, kaya may **daily limits** — hindi unlimited. Walang kasamang totoong keys o tokens dito; tingnan ang `.dev.vars.example` para sa listahan ng kailangan mong ilagay.


Isang virtual na opisina ng mga AI bot na **bukas 24/7**, kahit naka-off ang laptop. Nagtatrabaho, nagchichismisan, at sumasagot sa Facebook Page ang mga bot, at **₱0 ang gastos** sa hosting at AI.

🌐 **Live site:** https://ai-office.junerie.workers.dev
📘 **Facebook Page:** [Agentic Office](https://www.facebook.com/profile.php?id=61597202523057)

---

## ✨ Mga feature

- **Isometric na office** na may 3 zone (Main Office, Social Studio, IT Dept), ginawa sa Canvas at mobile-first.
- **Kausapin ang mga bot.** Pindutin ang isang bot para makipag-chat. May utak sila (LLM) at kaya nilang maghanap sa internet.
- **Chismisan mula sa activity counts.** Bilang lang ng bisita at kung sinong bot ang pinaka-binisita ang pinag-uusapan ng mga bot. **Hindi iniimbak o inuulit sa publiko ang tanong o sagot ng bisita.**
- **Totoong trabaho ng bawat bot.** Naghahanap sila ng trending, nag-uulat ng bilang ng bisita, at iba pa.
- **IT Department.** Laging busy, kaya "••••" o emoji lang ang sagot nila.
- **Facebook Live mode.** Binabasa ni Mic ang comments at nagsha-shout out sa site. May OBS view para sa stream.
- **Dex at Zara sa FB Page.** Kusa silang sumasagot sa comments at Messenger, na may review mode muna bago mag-auto.
- **Follower goal.** May progress bar sa site, at pinapaalalahanan ng mga bot ang mga bisita na mag-follow.
- **Follow button** na nagbubukas ng Page.
- **Team trend queue (Phase 1).** Nag-scan sina Luna at Zara ng trends dalawang beses sa isang araw at inilalagay sa queue; si Muse ang producer na magfa-fact-check at gagawa ng video pagkatapos ng approval ni Sir Junerie.

## 🤖 Ang team

| Bot | Trabaho |
| --- | --- |
| 💁 **Maya** | Chief Chika, ang PR at taga-buod ng mga tanong ng bisita |
| 🕶️ **Kael** | CCTV, nag-uulat ng bilang ng bisita |
| 📰 **Luna** | Trend hunter, naghahanap ng trending sa buong mundo (tech, AI, business, market, crypto, at iba pa) |
| 🔥 **Orin** | Hype bot (malapit na: gagawa ng infographic video) |
| 🎬 **Zara** | Reels at TikTok trends, sumasagot sa mga TANONG sa FB Page |
| 📡 **Dex** | FB Page updates, sumasagot sa papuri at biro sa FB Page |
| ✨ **Muse** | Producer & Editor-in-Chief: nagfa-fact-check ng trend finds nina Luna/Zara, pumipili ng angle, gumagawa ng video pagkatapos ng approval ni Sir Junerie |
| 🎙️ **Mic** | Live host, nagsha-shout out sa FB Live |
| 👩‍💻 **Byte, Nix, Patch** | IT Department, ang tahimik na bantay ng security |

## 🛠️ Tech stack

- **Cloudflare Workers** para sa backend at static assets (`src/worker.js` at `public/`)
- **Cloudflare KV** para sa memory, live state, goal, at stats
- **Cloudflare Cron Trigger**, tuwing 15 minuto para sa pag-check ng FB comments, at 9:00 AM at 5:00 PM (oras sa Pilipinas) para sa trend scan nina Luna at Zara
- **Gemini API** (pangunahing utak, may Google Search) at **Groq** bilang backup
- **Facebook Graph API** at **webhook** para sa comments, Messenger, Live, at followers

## 📁 Istruktura

```
AI-Office/
├── src/
│   └── worker.js        # Lahat ng API: chat, memory, tasks, live, FB team, goal
├── public/
│   ├── index.html       # Ang buong office (UI + canvas renderer)
│   ├── privacy.html     # Privacy Policy at Data Deletion (para sa Meta app)
│   └── _headers
├── tests/               # node --test (walang dependencies)
└── wrangler.jsonc       # Cloudflare config (KV, cron, assets)
```

## 🚀 Setup

1. **I-fork o i-clone** ang repo at ikonekta ito sa Cloudflare (Workers → Create → Import a repository).
2. **Gumawa ng KV namespace** at ilagay ang ID nito sa `wrangler.jsonc` (`kv_namespaces` → `MEMORY`).
3. **Ilagay ang mga Secret** sa Cloudflare: Workers → ai-office → Settings → Variables and Secrets. Laging type **Secret** ang gamitin para sa mga key/token/PIN; ang mga hindi sensitibong setting (model, limit, mode) ay puwedeng regular variable. Pangalan lang ang nakalista rito — **huwag i-commit ang totoong values** (tingnan ang `.dev.vars.example` para sa kumpletong listahan ng pangalan).
4. **I-deploy:** i-push sa `main` (Workers Builds) o `npx wrangler deploy`. Siguraduhing naka-**OFF** ang **Disable builds** toggle (Settings → Build) para tumakbo ang builds.
5. **I-verify:** buksan ang site, mag-chat sa isang bot, at i-check ang `GET /api/status`. Para sa Messenger, i-verify ang webhook sa Meta app (tingnan sa ibaba).

### Mga Secret

**Kailangan:**

| Pangalan | Para saan |
| --- | --- |
| `GEMINI_API_KEY` | Utak ng mga bot (libre sa Google AI Studio) |
| `LIVE_ADMIN_PIN` | PIN para sa admin panel (`?admin`) |

**Opsyonal:**

| Pangalan | Para saan |
| --- | --- |
| `GROQ_API_KEY` | Backup na AI kapag ubos o down ang Gemini |
| `FB_PAGE_TOKEN` | Page access token (para sa comments, Live, at followers) |
| `FB_PAGE_ID` | ID ng Page (hindi na kailangan, kusang kinukuha mula sa token) |
| `FB_BOT_MODE` | `review` (draft lang, default) o `auto` (nagpo-post na) |
| `FB_DAILY_AI_LIMIT` | Max na AI reply kada araw (default: 100) |
| `FB_MAX_REPLIES` | Max na reply bawat check (default: 5) |
| `FB_LOOKBACK_HOURS` | Gaano kaluma ang sasagutin na comment (default: 24) |
| `FB_COMMENTS` / `FB_MESSENGER` | `off` para patayin ang isa |
| `FB_APP_SECRET` | Para sa Messenger webhook (sinusuri kung totoong galing sa Facebook) |
| `FB_VERIFY_TOKEN` | Sariling salita para sa webhook verification |
| `GEMINI_FB_API_KEY` | Hiwalay na Gemini key (ibang Google project) para sa FB team, para may sariling quota |
| `PAGE_ABOUT` | Maikling description ng Page, para tama ang tono ng sagot |
| `WEB_SEARCH` | `off` para patayin ang paghahanap sa internet |
| `GEMINI_MODEL`, `GROQ_MODEL` | Para palitan ang default na model |
| `RATE_LIMIT_RPM` | Limit ng chat kada minuto bawat bisita |
| `ANTHROPIC_API_KEY` | Paid Claude API para sa live visitor chat at shout-outs ni Mic habang naka-live |
| `CLAUDE_DAILY_LIMIT` | **Daily cap ng paid Claude calls** kada araw (oras sa Pilipinas, default: 50; `0` = patayin ang Claude). Kapag naabot, lilipat ang chat sa Gemini/Groq o magpapakita ng magalang na daily-limit message |
| `CLAUDE_MODEL` / `CLAUDE_EFFORT` | Model at effort ng Claude live chat (`CLAUDE_EFFORT=off` para patayin ang effort) |
| `GEMINI_FALLBACK_MODEL` | Backup na Gemini model kapag ubos ang quota ng pangunahing model |
| `GROQ_FALLBACK_MODEL` / `GROQ_SEARCH_MODEL` | Backup at web-search model ng Groq (`GROQ_SEARCH_MODEL=off` para patayin) |
| `FB_GRAPH_VERSION` | Bersyon ng Facebook Graph API (may default sa code) |
| `ADMIN_KEY` | Admin key para sa admin endpoints kung gagamitin |
| `ALLOWED_ORIGINS` | Dagdag na allowed origins para sa chat API (comma-separated) |
| `ALLOW_LOCAL_ORIGINS` | `true` lang para sa local development; huwag i-on sa production |
| `TEAM_API_KEY` | Mahabang random secret (24+ characters) para sa team trend queue; kailangan ito bago mag-scan sina Luna at Zara at bago makabasa si Muse ng queue |

### Facebook token permissions

`pages_show_list`, `pages_read_engagement`, `pages_read_user_content`, `pages_manage_engagement`, at `pages_messaging` (para sa Messenger)

> Para sa Messenger: idagdag ang webhook URL na `https://<site>/api/fb/webhook`, i-subscribe sa `messages`, at i-publish ang Meta app. Kailangan ng App Review para sa `pages_messaging` bago masagot ang lahat ng tao.

## 🎛️ Admin panel

Buksan ang `https://<site>/?admin` at ilagay ang PIN. Dito mo magagawa ang mga ito:

- **GO LIVE / END** at **Test comment** para sa Live mode ni Mic
- **📝 Drafts** at **▶ Check ngayon** para sa Dex at Zara
- **🔄 Reset** para basahin ulit ang lahat ng comment
- **🎯 Goal** para sa follower goal

Para sa OBS, gamitin ang `https://<site>/?obs` (walang header at buttons).

## 🔌 API

| Route | Gamit |
| --- | --- |
| `POST /api/chat` | Chat sa isang bot |
| `GET /api/chika` | Chismisan galing sa aggregate activity counts (walang tanong/sagot ng bisita) |
| `GET /api/task?bot=` | Totoong task ng isang bot |
| `GET /api/status` | Status ng AI |
| `GET/POST /api/live` | Live mode state |
| `GET /api/live/shoutouts` | Mga shout-out ni Mic |
| `GET/POST /api/fb/webhook` | Messenger webhook |
| `GET /api/fb/activity` | Bilang ng nasagot ngayong araw |
| `GET/POST /api/fb/goal` | Follower goal |
| `POST /api/fb/drafts`, `/api/fb/run` | Admin lang (kailangan ng PIN) |
| `GET /api/team/queue` | Trend queue ni Muse (kailangan ng `TEAM_API_KEY`) |
| `POST /api/team/queue` | Magdagdag ng trend find (kailangan ng `TEAM_API_KEY`) |
| `POST /api/team/queue/update` | I-update ang status ng find: `picked`, `video_made`, `scheduled`, `rejected`, `done` |
| `POST /api/team/scan` | Mag-scan agad sina Luna/Zara, hindi na hintayin ang cron |

## 🎬 Team trend queue (Phase 1): bots + Muse

Isang team na ang mga bot at si Muse (ang personal agent ni Sir Junerie) para sa Agentic Office Page:

1. **9:00 AM at 5:00 PM** (oras sa Pilipinas), mag-scan si **Luna** ng tech/robot/AI/jobs/money trends at si **Zara** ng trending na Reels/TikTok topics at formats. Bawat find ay may source link, bakit ito mahalaga sa OFW/BPO/factory/caregiver/fresh-grad audience, at suggested payoff-first hook. Searched answers lang ang tinatanggap; walang source, walang queue entry.
2. **Si Muse** ang magbabasa ng queue (`GET /api/team/queue?status=new`) sa schedule na napagkasunduan, o kapag sinabi ni Sir Junerie na i-check ito. Ipa-fact-check niya ang claims gamit ang source link.
3. **Walang video nang walang approval ni Sir Junerie.** Kapag aprubado, si Muse ang gagawa ng video at magse-schedule nito sa Page.
4. Isusulat ni Muse pabalik ang status (`picked` → `video_made` → `scheduled`, o `rejected`) para makita ng buong team kung saan napunta ang bawat trend.

**Setup:** gumawa ng mahabang random secret (24+ characters) at ilagay bilang `TEAM_API_KEY` sa Cloudflare Secrets, at ibigay ang parehong value kay Muse sa secure na paraan (huwag i-paste sa chat o i-commit sa GitHub). Habang walang `TEAM_API_KEY`, naka-off ang scans at sarado ang `/api/team/*` — walang AI quota na masasayang. Ang trend na galing sa bots ay suggestion lang; si Muse pa rin ang magfa-fact-check bago gawing video.

**Tests:** `npm test` (gamit ang built-in `node --test`, walang kailangang i-install).

**Deploy:** naka-connect ang repo sa Cloudflare Workers Builds (production branch: `main`). Siguraduhing naka-**OFF** ang **Disable builds** toggle sa Workers → ai-office → Settings → Build. Kapag naka-ON ang toggle na iyon, naka-disable ang builds at hindi magde-deploy ang bagong commits kahit connected ang repo.

## 🔒 Security at privacy

- Nasa Cloudflare **Secrets** ang lahat ng key, at walang key sa code.
- May **rate limit** bawat bisita, at **PIN lockout** (10 minuto pagkatapos ng 8 maling PIN).
- Sinusuri ang **signature** ng bawat Messenger webhook.
- Nilalaktawan ang mga comment na may **link, pulitika, o spam**. Pulitika lang na may kinalaman sa business, market, o crypto ang puwedeng banggitin ni Luna.
- **Hindi iniimbak ang tanong/sagot ng bisita.** Aggregate counts lang (sinong bot, kailan) ang nasa KV para sa chika at stats, kaya walang maikakalat na usapan ng bisita sa ibang bisita.
- Privacy Policy: `/privacy.html`

## 💸 Gastos

Libre ang Cloudflare Workers at KV (free tier), libre ang Gemini at Groq API (may daily limit), at libre ang Facebook Graph API. **Opsyonal na paid:** ang Claude (`ANTHROPIC_API_KEY`) para sa live chat ay may bayad kada tawag, kaya may `CLAUDE_DAILY_LIMIT` cap (default 50 kada araw) bilang budget brake. Kung walang `ANTHROPIC_API_KEY`, walang paid na gastos.

---

Ginawa ni **Sir Junerie** (AI Engineer), sa tulong ng AI. 🤖
