# 🏢 AI Agent Office HQ

> **Public source code** ng AI Office ng [Agentic Office](https://www.facebook.com/profile.php?id=61597202523057) — ang virtual office ng AI bots ni Junerie. Live demo: https://ai-office.junerie.workers.dev
>
> Para patakbuhin ang sarili mong copy, kailangan mo ng sarili mong API keys at accounts (Cloudflare Workers + KV, Gemini/Groq, atbp.). Naka-set up ito sa **Free Tier** ng mga serbisyong nabanggit, kaya may **daily limits** — hindi unlimited. Walang kasamang totoong keys o tokens dito; tingnan ang `.dev.vars.example` para sa listahan ng kailangan mong ilagay.


Isang virtual na opisina ng mga AI bot na **bukas 24/7**, kahit naka-off ang laptop. Nagtatrabaho, nagchichismisan, at sumasagot sa Facebook Page ang mga bot, at **₱0 ang gastos** sa hosting at AI.

🌐 **Live site:** https://ai-office.junerie.workers.dev
📘 **Facebook Page:** [Agentic Office](https://www.facebook.com/profile.php?id=61597202523057)

---

## 🆕 Mga bagong update

> Ang mga screenshot ay galing sa local preview na may sample data lang.

### 🏢 Office
May mga kamay na ang mga bot, at "AGENTIC OFFICE AI HQ" na ang nakasulat sa pader.

![Ang office](docs/screenshots/office.jpg)

### 🩺 Admin Dashboard
Full screen sa PC o laptop, may sidebar, at may bilang ng bot na may problema, babala, OK at naka-off.

![Status tab](docs/screenshots/admin-status.jpg)

### ⚙️ Bot Tasks
Baguhin ang task ng bawat bot nang walang deploy.

![Bot Tasks tab](docs/screenshots/admin-bot-tasks.jpg)

### 🤖 Bots
Palitan ang pangalan at kulay, i-hide o i-unhide, at magdagdag ng bot (hanggang 15).

![Bots tab](docs/screenshots/admin-bots.jpg)

### 📱 Sa phone
<img src="docs/screenshots/admin-mobile.jpg" alt="Admin Dashboard sa phone" width="300">

---

## ✨ Mga feature

- **Isometric na office** na may 3 zone (Main Office, Social Studio, IT Dept), ginawa sa Canvas at mobile-first.
- **Kausapin ang mga bot.** Pindutin ang isang bot para makipag-chat. May utak sila (LLM) at kaya nilang maghanap sa internet.
- **Chismisan mula sa activity counts.** Bilang lang ng bisita at kung sinong bot ang pinaka-binisita ang pinag-uusapan ng mga bot. **Hindi iniimbak o inuulit sa publiko ang tanong o sagot ng bisita.**
- **Totoong trabaho ng bawat bot.** Naghahanap sila ng trending, nag-uulat ng bilang ng bisita, at iba pa.
- **IT Department.** Laging busy, kaya "••••" o emoji lang ang sagot nila.
- **Facebook Live mode.** Binabasa ni Mic ang comments at nagsha-shout out sa site. May OBS view para sa stream.
- **Dex at Zara sa FB Page.** Kusa silang sumasagot sa comments at Messenger, na may review mode muna bago mag-auto. Sa technical/legal na tanong (hal. 13th month pay), magfa-fact-check muna sila gamit ang search at ibabase ang sagot sa batas o opisyal na advisory (hal. DOLE Labor Advisory) na may citation; kung hindi ma-verify, hindi sila manghuhula — sasabihing iche-check muna at ipapasa kay Muse. General information lang, hindi legal advice. **Si Muse ang backup commenter** (2026-12-16): kapag down sina Zara at Dex (hal. token/permission error o walang sumasagot), si Muse mismo ang magpo-post ng engagement comment at comment replies bilang Page, pirmado ng `~Muse` sa sariling huling linya, sumusunod sa parehong law-based fact-check rule sa technical/legal na tanong, at iche-check muna ang existing comments para walang duplicate at walang double reply kung nakasagot na si Zara o Dex.
- **Follower goal.** May progress bar sa site, at pinapaalalahanan ng mga bot ang mga bisita na mag-follow.
- **Follow button** na nagbubukas ng Page.
- **Team trend queue.** Mag-scan sina Luna (Mindanao trends at karapatan/benepisyo sa batas) at Kael (OFW updates) dalawang beses sa isang araw (oras sa Pilipinas), at si Orin (crypto, stocks, at commodities news) ayon sa US market hours at inilalagay sa queue; si Muse ang producer na magfa-fact-check, susulat ng buong script, caption, at engagement comment, at gagawa ng video. Si Zara ay sa Messenger at Page comments na lang.

## 🤖 Ang team

| Bot | Trabaho |
| --- | --- |
| 💁 **Maya** | Chief Chika at PR Officer: nag-uulat ng totoong activity ng office (bilang lang) at host ng mga bisita. Hindi na siya scriptwriter mula 2026-12-21 (kinakain nito ang Gemini quota); si Muse na ulit ang gumagawa ng script |
| 🕶️ **Kael** | OFW news scout: naghahanap ng OFW updates — deployment at job orders, remittance/padala, DMW/OWWA advisories, benepisyo, OFW sa Taiwan, pamilya ng OFW sa Mindanao, babala sa scam at illegal recruitment — facts lang na may petsa at source, may limitasyon at caveat, walang papuri sa kasalukuyang administration; CCTV visitor radar din, nag-uulat ng bilang ng bisita |
| 📰 **Luna** | Trend hunter na naka-focus sa Mindanao (tech, AI, robot, trabaho, presyo, agrikultura, enerhiya, transportasyon, at padala ng OFW); dagdag na trabaho: karapatan ng Filipino ayon sa batas at benepisyong ibinigay ng batas sa naunang administration pero tinanggal, binawasan, nag-expire, o binago — may pangalan/taon ng batas, status ngayon, ebidensya ng pagbabago, at kasalukuyang katumbas kung meron; neutral, walang papuri sa kasalukuyang administration, walang partisan na claim na walang patunay, alegasyon ay may label |
| 📈 **Orin** | Markets scout: naghahanap ng crypto, stocks (PSE), at commodities (ginto, langis, bigas at bilihin) news — facts lang na may presyo, petsa, at source; walang financial advice |
| 💬 **Zara** | Messenger at Page comments: sumasagot sa mga TANONG sa FB Page at Messenger, may signature na — Zara. Technical/legal na tanong (13th month pay, sahod, overtime, SSS/PhilHealth/Pag-IBIG, buwis, kontrata): fact-check muna via search, sagot na nakabase at may citation sa batas/opisyal na advisory (hal. DOLE Labor Advisory), batas hiwalay sa opinyon, general information lang hindi legal advice; kung hindi sigurado, iche-check muna at ipapasa kay Muse, walang hula |
| 📡 **Dex** | FB Page updates, sumasagot sa papuri at biro sa FB Page. Parehong technical/legal rule ni Zara: fact-check muna, base sa batas/advisory na may citation, walang hula; kung hindi sigurado, iche-check muna at ipapasa kay Muse |
| ✨ **Muse** | Producer & Editor-in-Chief: fact-check ng finds, buong script/caption/engagement comment ng piniling find, at video; **backup commenter din**: kapag down sina Zara at Dex, si Muse ang magpo-post ng engagement comment at comment replies bilang Page na pirmado ng `~Muse` sa sariling huling linya (hindi — Zara/— Dex), law-based fact-check muna sa technical/legal na tanong na may citation sa batas/opisyal na advisory, iche-check muna ang existing comments/replies para walang duplicate at walang double reply kung nakasagot na si Zara o Dex |
| 🎙️ **Mic** | Live host, nagsha-shout out sa FB Live |
| 👩‍💻 **Byte, Nix, Patch** | IT Department, ang tahimik na bantay ng security |

## 🛠️ Tech stack

- **Cloudflare Workers** para sa backend at static assets (`src/worker.js` at `public/`)
- **Cloudflare KV** para sa memory, live state, goal, at stats
- **Cloudflare Cron Trigger**, tuwing 15 minuto para sa pag-check ng FB comments; 9:00 AM at 5:00 PM (oras sa Pilipinas) para sa trend scan ni Luna at 9:15 AM at 5:15 PM para kay Kael, hiwalay na cron run para hindi siya ma-rate limit pagkatapos ni Luna; at para kay Orin, Lunes hanggang Biyernes ayon sa US market hours — 9:00 AM ET (bago magbukas ang US market) at 4:30 PM ET (pagkatapos magsara). Sa oras sa Taipei: kapag EST, 10:00 PM at 5:30 AM kinabukasan; kapag EDT (daylight saving), 9:00 PM at 4:30 AM kinabukasan. UTC ang cron ng Cloudflare kaya parehong DST variant ang naka-schedule at ang worker ang nagsasala ng tamang ET na oras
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
| `FB_DAILY_AI_LIMIT` | Max na AI reply kada araw (default: 25) |
| `FB_MAX_REPLIES` | Max na reply bawat check (default: 5) |
| `FB_LOOKBACK_HOURS` | Gaano kaluma ang sasagutin na comment (default: 24) |
| `FB_COMMENTS` / `FB_MESSENGER` | `off` para patayin ang isa |
| `FB_APP_SECRET` | Para sa Messenger webhook (sinusuri kung totoong galing sa Facebook) |
| `FB_VERIFY_TOKEN` | Sariling salita para sa webhook verification |
| `GEMINI_FB_API_KEY` | Hiwalay na Gemini key (ibang Google project) para sa FB team, para may sariling quota |
| `PAGE_ABOUT` | Maikling description ng Page, para tama ang tono ng sagot |
| `WEB_SEARCH` | `off` para patayin ang paghahanap sa internet |
| `GEMINI_MODEL`, `GROQ_MODEL` | Para palitan ang default na model |
| `GEMINI_LITE_MODEL` | Flash-Lite model para sa visitor chat, ordinaryong FB replies, chika, at bot tasks (default: `gemini-2.5-flash-lite`); ang Flash + search ay para sa legal fact-check at search sa office chat lang |
| `CHAT_DAILY_AI_LIMIT` | Global daily cap ng AI visitor chat (default: 150 kada araw, oras sa Pilipinas) |
| `CHAT_DAILY_SEARCH_LIMIT` | Max visitor chat kada araw na puwedeng gumamit ng Flash + Google Search (default: 5; lampas dito, Flash-Lite na walang search) |
| `SCAN_GEMINI` | `on` para ibalik ang Gemini + Google Search bilang unang provider ng scans (hal. kapag may billing na). Default: off, RSS + Qwen ang scans |
| `RATE_LIMIT_RPM` | Limit ng chat kada minuto bawat bisita |
| `TIKTOK_CLIENT_KEY` / `TIKTOK_CLIENT_SECRET` | Galing sa TikTok app mo (developers.tiktok.com); para makapag-upload si Muse ng video bilang draft sa TikTok inbox mo |
| `TIKTOK_DAILY_UPLOAD_LIMIT` | Max TikTok drafts kada araw (default: 5) |
| `ANTHROPIC_API_KEY` | Paid Claude API para sa live visitor chat at shout-outs ni Mic habang naka-live |
| `CLAUDE_DAILY_LIMIT` | **Daily cap ng paid Claude calls** kada araw (oras sa Pilipinas, default: 50; `0` = patayin ang Claude). Kapag naabot, lilipat ang chat sa Gemini/Groq o magpapakita ng magalang na daily-limit message |
| `CLAUDE_MODEL` / `CLAUDE_EFFORT` | Model at effort ng Claude live chat (`CLAUDE_EFFORT=off` para patayin ang effort) |
| `GEMINI_FALLBACK_MODEL` | Backup na Gemini model kapag ubos ang quota ng pangunahing model |
| `GROQ_FALLBACK_MODEL` / `GROQ_SEARCH_MODEL` | Backup at web-search model ng Groq (`GROQ_SEARCH_MODEL=off` para patayin) |
| `FB_GRAPH_VERSION` | Bersyon ng Facebook Graph API (may default sa code) |
| `ADMIN_KEY` | Admin key para sa admin endpoints kung gagamitin |
| `ALLOWED_ORIGINS` | Dagdag na allowed origins para sa chat API (comma-separated) |
| `ALLOW_LOCAL_ORIGINS` | `true` lang para sa local development; huwag i-on sa production |
| `TEAM_API_KEY` | Mahabang random secret (24+ characters) para sa team trend queue; kailangan ito bago mag-scan sina Luna, Kael, at Orin at bago makabasa si Muse ng queue |
| `QWEN_MODEL` / `QWEN_DAILY_SCAN_LIMIT` | Ito na ang PANGUNAHING scan provider (2026-12-21; Groq search ang backup, hindi na Gemini): babasahin ng Worker ang RSS ng mga PH news site at si Qwen sa Workers AI (binding `AI` sa `wrangler.jsonc`, walang key) ang pipili ng 3 pinakamagandang balita. Default model `@cf/qwen/qwen3.8-27b`; default limit 12 Qwen scan kada araw (libre ang 10,000 neurons/araw, mga 400 kada scan). Galing sa RSS feed mismo ang link, hindi sa AI. |

### Facebook token permissions

`pages_show_list`, `pages_read_engagement`, `pages_read_user_content`, `pages_manage_engagement`, at `pages_messaging` (para sa Messenger)

> Para sa Messenger: idagdag ang webhook URL na `https://<site>/api/fb/webhook`, i-subscribe sa `messages`, at i-publish ang Meta app. Kailangan ng App Review para sa `pages_messaging` bago masagot ang lahat ng tao.

## 🎛️ Admin panel

Buksan ang `https://<site>/#admin=<ADMIN_KEY>` at ilagay ang PIN. Sa PC o laptop (1024px pataas) **full screen** ang dashboard; sa phone, panel ito. May tabs: Status, Bot Tasks, Live, FB & IG, at Boss; pindutin ang ✕ para bumalik sa office. Dito mo magagawa ang mga ito:

- **⚙️ Bot Tasks**: baguhin ang task ng bawat bot nang walang deploy:
  - Luna, Kael, Orin: on/off ng scan, oras ng scan (hanggang 4, sa :00/:15/:30/:45; PHT para kina Luna at Kael, New York time Lun-Biy para kay Orin), at ang mismong task
  - Dex & Zara (nasa card ni Zara): on/off ng FB comments, Messenger, at Instagram, at dagdag na utos sa pagsagot
  - Office task report: on/off at task text; lahat ng bot: dagdag na utos sa chat
  - Naka-save sa KV (`bot_config_v1`); "Ibalik sa default" para bumalik sa nasa code. Ang `off` sa Cloudflare variables ay nananaig pa rin. Ang video work ni Muse ay nasa labas ng Worker kaya hindi ito sakop.
- **🤖 Bots**: palitan ang pangalan at kulay ng bawat bot, i-hide o i-unhide, at magdagdag ng bot (hanggang **15** lahat, kasama si Mic at ang naka-hide). Ang mga dagdag lang ang puwedeng tanggalin.
  - Ang hide ay sa office lang: tuloy pa rin ang scan at comment replies (patayin iyon sa Bot Tasks). Ang pirma sa FB/IG replies (`— Zara`, `— Dex`) ay hindi nagbabago kapag pinalitan ang pangalan.
- **GO LIVE / END** at **Test comment** para sa Live mode ni Mic
- **📝 Drafts** at **▶ Check ngayon** para sa Dex at Zara
- **🔄 Reset** para basahin ulit ang lahat ng comment
- **🎯 Goal** para sa follower goal
- **📊 Gemini quota** card sa Admin Dashboard: ilang Gemini call kada gumagamit (chat, chika, bot tasks, FB/IG/Messenger replies, legal fact-check) ngayong araw ng Google (reset mga 3–4 PM PHT), at kung saan nag-429
- **📸 Instagram**: Connect, Status (comment ID, author, sagot), at Check ngayon para sa @agentic.office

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
| `POST /api/admin/dashboard` | Admin Dashboard (kailangan ang PIN): task ng bawat bot, huling at susunod na takbo, at mga problema/error |
| `GET/POST /api/fb/webhook` | Messenger webhook |
| `GET /api/fb/activity` | Bilang ng nasagot ngayong araw |
| `GET/POST /api/fb/goal` | Follower goal |
| `POST /api/fb/drafts`, `/api/fb/run` | Admin lang (kailangan ng PIN) |
| `GET/POST /api/ig/webhook` | Instagram comments webhook (signed ng `IG_APP_SECRET`) |
| `GET /api/ig/callback` | Babalikan pagkatapos payagan ang Instagram connect |
| `POST /api/ig/connect`, `/api/ig/status`, `/api/ig/run` | Admin lang (kailangan ng PIN): connect link, status at log, at Check ngayon |
| `GET /api/team/queue` | Trend queue ni Muse (kailangan ng `TEAM_API_KEY`) |
| `POST /api/team/queue` | Magdagdag ng trend find (kailangan ng `TEAM_API_KEY`) |
| `POST /api/team/queue/update` | I-update ang status ng find: `chosen` (pinili ni Sir Junerie, isusulat ni Muse ang script), `picked`, `video_made`, `scheduled`, `rejected`, `done` |
| `POST /api/team/scan` | Mag-scan agad sina Luna/Kael/Orin, hindi na hintayin ang cron |
| `POST /api/team/tiktok/connect` | Gumawa ng one-time link (10 minuto) para i-connect ang TikTok mo |
| `GET /api/team/tiktok/status` | Naka-connect ba ang TikTok; may `?publish_id=` para makita ang progress ng isang upload |
| `POST /api/team/tiktok/upload?id=<queue id>` | Si Muse: ipadala ang MP4 (body, `Content-Type: video/mp4`, hanggang 64 MB) bilang draft sa TikTok inbox mo |
| `GET /api/team/status` | Huling resulta ng scan ng bawat bot (kailan, ilan ang naidagdag, o ang error kung pumalya) (kailangan ng `TEAM_API_KEY`) |
| `POST /api/team/script` | Retired (410): wala nang script si Maya. Si Muse ang gumagawa ng script at sine-save ito gamit ang `POST /api/team/queue/update` (`script`, `caption`, `comment`, `scriptSources`) |

## 🎬 Team trend queue: Luna, Kael, at Orin finds, Muse scripts at renders

Isang team na ang mga bot at si Muse (ang personal agent ni Sir Junerie) para sa Agentic Office Page:

1. **9:00 AM at 5:00 PM** (oras sa Pilipinas), mag-scan si **Luna** ng Mindanao-focused na tech/robot/AI/jobs/money trends (Davao, Cagayan de Oro, General Santos, Zamboanga, Cotabato, Butuan, Iligan, BARMM) at mag-research ng karapatan ng Filipino ayon sa batas at benepisyong ibinigay ng batas sa naunang administration pero tinanggal, binawasan, nag-expire, o binago (bawat find: pangalan at taon ng batas, karapatan/benepisyo at sino ang kwalipikado, status ngayon, ebidensya ng pagtanggal o pagbabago na may petsa, at kasalukuyang katumbas kung meron; mas mabuti kung opisyal na source tulad ng Official Gazette, Kongreso, Korte Suprema, o implementing agency; neutral lang, walang papuri sa kasalukuyang administration, walang partisan na claim na walang dokumentong patunay, at ang alegasyon ay lalagyan ng label), at si **Kael** (9:15 AM at 5:15 PM, 15 minuto pagkatapos ni Luna; RSS news + Qwen ang gamit ng tatlo, Groq search ang backup) ng OFW updates: deployment at job orders, remittance/padala fees at rules, DMW/OWWA advisories at benepisyo, OFW sa Taiwan, pamilya ng OFW sa Mindanao, at babala sa scam at illegal recruitment. Kay Kael, facts lang na may petsa o effectivity at source (mas mabuti kung opisyal na DMW/OWWA/DOLE/BSP/MECO advisory); hiwalay ang opisyal na advisory sa plano o haka-haka, kasama ang eligibility, limitasyon, exclusion, deadline, at caveat, walang pangako ng trabaho o benepisyo, at walang papuri sa kasalukuyang administration. Si **Orin** naman ay mag-scan ng crypto, stocks (PSE), at commodities (ginto, langis, bigas at iba pang bilihin) news ayon sa US market hours, Lunes hanggang Biyernes: **9:00 AM ET** (30 minuto bago magbukas ang US market; 10:00 PM Taipei kapag EST, 9:00 PM kapag EDT) at **4:30 PM ET** (30 minuto pagkatapos magsara; 5:30 AM Taipei kinabukasan kapag EST, 4:30 AM kapag EDT). Kay Orin, facts lang: ang presyo o galaw ay may halaga, petsa o period, at source; hiwalay ang totoong nangyari sa prediction ng analyst (lalagyan ng label na prediction), at walang financial advice o pangako ng kita. Bawat find ay may source link (galing sa RSS feed mismo), bakit ito mahalaga sa OFW/BPO/factory/caregiver/fresh-grad audience, at suggested payoff-first hook. Walang source, walang queue entry.
2. **Si Muse na ulit ang scriptwriter** (2026-12-21): tinanggal ang script ni Maya dahil kinakain nito ang libreng Gemini + Google Search quota. Choice gate pa rin: script lang para sa find na pinili ni Sir Junerie (`chosen`), at facts lang na may source.
3. **Si Muse** ang magfa-fact-check ng finds tuwing 5:00 AM at ipapadala kay Sir Junerie isa-isa; ang pinili lang ang magiging `chosen`. Si Muse ang susulat ng buong script, caption, at engagement comment ayon sa tagalog-infographic-video skill, ise-save ito sa queue item (`POST /api/team/queue/update`), at gagawa ng video (voice, scenes, render, schedule).
4. Isusulat ni Muse pabalik ang status (`new` → `chosen` → `script_ready` → `picked` → `video_made` → `scheduled`, o `rejected`) para makita ng buong team kung saan napunta ang bawat trend.
5. **Backup commenter si Muse** (2026-12-16): sina Zara at Dex ang pangunahing sumasagot sa Page comments at Messenger, pero kapag down sila (hal. Page token/permission error, walang activity, o hindi sumasagot sa inaasahang check), si Muse ang sasalo — magpo-post siya ng engagement comment sa bagong video at sasagot sa comment replies bilang Page. Bawat post/reply ni Muse ay nagtatapos sa signature na `~Muse` sa sariling huling linya (idagdag kung kulang sa draft, huwag doblehin ang pirma; sina Zara/Dex ay may sariling — Zara/— Dex). Sa technical/legal na tanong (hal. 13th month pay, sahod, overtime, SSS/PhilHealth/Pag-IBIG, buwis, kontrata), parehong rule: fact-check muna, sagot na nakabase at may citation sa batas o opisyal na advisory (hal. DOLE Labor Advisory), batas hiwalay sa opinyon, general information lang hindi legal advice, walang hula ng numero/deadline/kwalipikasyon; kung hindi ma-verify, sabihing iche-check muna. Bago mag-post, iche-check ni Muse ang existing comments at replies ng post: kung may engagement comment na, huwag nang mag-duplicate; kung nakasagot na si Zara o Dex sa isang comment, huwag nang mag-double reply.

**Setup:** gumawa ng mahabang random secret (24+ characters) at ilagay bilang `TEAM_API_KEY` sa Cloudflare Secrets, at ibigay ang parehong value kay Muse sa secure na paraan (huwag i-paste sa chat o i-commit sa GitHub). Habang walang `TEAM_API_KEY`, naka-off ang scans at sarado ang `/api/team/*` — walang AI quota na masasayang. Ang trend na galing sa bots ay suggestion lang; si Muse pa rin ang magfa-fact-check bago gawing video.

**Free-tier guard (2026-12-21):** Ang scans ay RSS + Qwen (Workers AI) na, hindi Gemini, at wala nang script si Maya. Ang Gemini ay para sa chat at replies: Flash + Google Search para lang sa legal/technical comment fact-check at search sa office chat. Visitor chat, ordinaryong FB replies (max 25 kada araw), chika (30-minutong cache), at bot tasks (6-na-oras na search cache) ay Flash-Lite; may global daily cap ang visitor chat (150) at search chat (5). Kapag ubos ang Flash-Lite quota, Groq ang backup at hindi kakainin ang Flash search quota.

**Tests:** `npm test` (gamit ang built-in `node --test`, walang kailangang i-install).

**Deploy:** naka-connect ang repo sa Cloudflare Workers Builds (production branch: `main`). Siguraduhing naka-**OFF** ang **Disable builds** toggle sa Workers → ai-office → Settings → Build. Kapag naka-ON ang toggle na iyon, naka-disable ang builds at hindi magde-deploy ang bagong commits kahit connected ang repo. **Isang cron lang** (`*/15 * * * *`) ang nasa `wrangler.jsonc`, at doon na rin pinipili ang oras ng scans nina Luna, Kael, at Orin. Huwag nang magdagdag ng cron: 5 lang ang limit ng Workers Free plan sa **buong account** (kasama ang ibang Workers mo); kapag lumampas, naa-upload ang code pero hindi naa-update ang schedule (error code 10072), kaya hindi tumatakbo ang bagong scan times. Pagkatapos ng bawat merge, tingnan kung **success** ang "Workers Builds: ai-office" check sa commit sa GitHub.

## 🎵 TikTok: si Muse ang nag-a-upload, ikaw ang nagpo-post

Pagkatapos gawin ni Muse ang video, siya rin ang mag-a-upload nito sa TikTok mo bilang **draft** (Content Posting API, "upload to inbox", scope `video.upload`). Darating ito sa **TikTok inbox/notifications** mo, at **ikaw ang pipindot ng Post** sa TikTok app, kaya walang lalabas na public nang hindi mo inaaprubahan. Gumagana ito sa personal account. Ang direct post na walang pindot mo ay kailangan pa ng audit ng TikTok, kaya hindi ito ginagamit dito.

**Setup (isang beses):**

1. Sa [developers.tiktok.com](https://developers.tiktok.com), gumawa ng app at idagdag ang **Login Kit** at **Content Posting API** (scope `video.upload`).
2. Ilagay ang redirect URI: `https://<worker mo>/api/tiktok/callback`.
3. Ilagay ang **Client Key** at **Client Secret** bilang `TIKTOK_CLIENT_KEY` at `TIKTOK_CLIENT_SECRET` sa Cloudflare Secrets (huwag sa chat o GitHub).
4. I-connect: `POST /api/team/tiktok/connect` (may `TEAM_API_KEY`), buksan ang `authorizeUrl` sa loob ng 10 minuto, mag-log in sa TikTok, at payagan ang pag-upload ng video.
5. I-check: `GET /api/team/tiktok/status` ay dapat `connected: true`.

**Para kay Muse:** `POST /api/team/tiktok/upload?id=<queue id>` na may MP4 bilang body. Ang find na pinili mo lang (`chosen` pataas) ang puwedeng i-upload, isang beses lang bawat find, at hanggang 5 kada araw. Naka-save ang `tiktokPublishId` sa queue item; tingnan ang progress gamit ang `GET /api/team/tiktok/status?publish_id=...`.

## 📸 Instagram: sumasagot sina Dex at Zara sa @agentic.office

Sumasagot sina Dex at Zara sa bagong **top-level comments** ng sariling Instagram account na **@agentic.office** (Instagram API, **Standard Access** lang dahil sariling account). Dalawang paraan ng login: **Facebook login** (Page token na meron ka na) o **Instagram login** (Connect button). Pareho ang utak nila sa FB Page: fact-check at may citation sa legal/technical na tanong, Taglish, at pirma `— Dex` o `— Zara`. Dagdag na rule sa Instagram: kapag may nagduda sa numero o claim, malinaw na paliwanag na may halimbawa at step-by-step computation, at sinasabi kung alin ang halimbawa/assumed at alin ang aktwal. Walang selling o promotion.

- **Anti-loop at dedupe:** hindi sinasagot ang comment ng @agentic.office mismo o ang may pirmang `— Dex`, `— Zara`, o `~Muse`; isang sagot lang kada comment ID (naka-save sa KV); hindi sinasagot ang naka-hide na comment at ang reply sa loob ng thread.
- **Free tier:** iisang daily AI budget kasama ang FB Page (`FB_DAILY_AI_LIMIT`, default 25). Flash-Lite sa ordinaryong sagot; Flash + search lang sa legal/technical na tanong. Ang papuri sa legal na post (hal. "Astig nito!") ay hindi ginagawang legal fact-check.
- **Webhook + polling:** real-time sa webhook (`comments` field); habang hindi pa live ang webhook, ang 15-minutong cron ang nagbabasa ng 5 pinakabagong post. Ang TikTok comments ay wala rito (walang comment endpoint ang TikTok app natin).

**Setup A — Facebook login (kung "API setup with Facebook login" lang ang nasa Meta app mo):**

1. Siguraduhing **Professional** (Business/Creator) ang @agentic.office at naka-link sa Facebook Page mo.
2. Sa Meta app → Use cases → Instagram API → Permissions and features, i-**Add** ang `instagram_basic`, `instagram_manage_comments`, `pages_read_engagement`, at `pages_show_list` (pati `business_management` kung nasa business portfolio ang Page).
3. Gumawa ulit ng **Page token** na may mga permission na iyon (Graph API Explorer → `me/accounts` → `access_token` ng Page) at palitan ang `FB_PAGE_TOKEN` sa Cloudflare Secrets.
4. Idagdag ang `IG_LOGIN=facebook` at `IG_BOT_MODE=auto`. Walang Connect button sa mode na ito; pindutin lang ang **📋 Status** sa `?admin`.
5. Webhook (opsyon): sa Webhooks ng app, piliin ang **Instagram**, callback `https://<worker mo>/api/ig/webhook`, verify token = `FB_VERIFY_TOKEN` (o `IG_VERIFY_TOKEN`), at i-subscribe ang `comments`. `FB_APP_SECRET` ang ginagamit sa signature. Habang hindi pa ito gumagana, polling kada 15 minuto ang sasagot.

**Setup B — Instagram login (kung may "API setup with Instagram login" at Instagram app ID/secret):**

1. Sa Meta app mo, idagdag ang **Instagram** product → **API setup with Instagram login**. Idagdag ang @agentic.office (professional account) bilang tester/account ng app.
2. Business login redirect URL: `https://<worker mo>/api/ig/callback`.
3. Sa Cloudflare Secrets: `IG_APP_ID` at `IG_APP_SECRET` (ang **Instagram** app ID/secret na nasa page na iyon, hindi ang Facebook app secret) at `IG_VERIFY_TOKEN` (kahit anong mahabang random na text). Huwag sa chat o GitHub.
4. Sa `?admin` → **📸 Instagram** → **🔗 Connect Instagram**, buksan ang link sa loob ng 10 minuto, mag-log in bilang @agentic.office, at payagan ang `instagram_business_basic` at `instagram_business_manage_comments`. Sa KV lang naka-save ang 60-day token at kusang nire-refresh ng cron.
5. Webhook: callback URL `https://<worker mo>/api/ig/webhook`, verify token = `IG_VERIFY_TOKEN`, i-subscribe ang `comments` field. (Kailangang naka-Live ang app para dumating ang webhooks; habang hindi pa, polling ang gumagana.)
6. Mode: `IG_BOT_MODE=auto` para mag-post; kung wala, susundin ang `FB_BOT_MODE` (default `review` = draft lang). Iba pang opsyon: `IG_POLL=off` kapag gumagana na ang webhook, `IG_COMMENTS=off`, `IG_MAX_REPLIES` (default 5 kada takbo), `IG_LOOKBACK_HOURS` (default 48).
7. Test: mag-comment sa isang post gamit ang ibang account, pindutin ang **▶ Check ngayon** (o hintayin ang webhook), at tingnan sa **📋 Status** ang comment ID, author, at sagot.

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

## 📄 License

MIT. Tingnan ang [LICENSE](LICENSE).
