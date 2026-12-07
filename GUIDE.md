# Mochi Shorts: setup, automation and making money

## 1. What's in this project

| Part | What it does |
|---|---|
| `src/Mochi.tsx` | The character: an original marshmallow creature with 8 moods (happy, curious, shocked, sad, love, sleepy, determined, proud) and blinking, breathing and moving arms |
| `src/Episode.tsx` | Turns one `episodes/*.json` into a vertical 1080×1920 video. Captions pop in word by word, CAPS words turn yellow, the camera punches in on every cut, the screen shakes on shocked moments, and there's a sound effect on every scene |
| `src/Props.tsx` | Snow, hearts, stars, rain, confetti, cookie, zzz and sparkles |
| `scripts/make-audio.mjs` | Generates the music and sound effects from code, so there's **zero copyright risk** |
| `episodes/001–008.json` | 8 finished episodes (more than a week) |
| `.github/workflows/daily.yml` | Every day it renders the next episode, saves the MP4 and uploads it to YouTube (once the upload keys are added) |

Writing a new episode just means writing a JSON file. Each scene has `text`, `mood`, `action` (idle/jump/shake/spin/wiggle/shrink/zoom/fall), `prop` and `seconds`.

To preview the videos on your own computer, run `npm install` and then `npm run studio`.

## 2. Why people won't skip (the rules built into every episode)
1. **The hook is on frame 1.** There's no intro or logo. The first line creates a question ("Mochi has NEVER seen snow").
2. **A cut every ~2 seconds**, with a zoom punch and a sound effect each time. This resets attention.
3. **A twist at about 70% of the video** ("...it melted", "it's SATURDAY").
4. **15–20 seconds long.** For Shorts, a high % watched beats long videos.
5. **The ending asks for something** (comment, tag, follow) and runs straight back into the start, so the loop counts as a rewatch.
6. **The same character every day.** People follow a *character*, not random clips. This is also your main business asset (see section 5).

## 3. Where to post (all of them, same video)

| Platform | Auto-upload? | Pays? |
|---|---|---|
| **YouTube Shorts** (main) | Yes, with the script in this project | Yes, once you're in the Partner Program |
| **TikTok** | The API only posts *private* videos until TikTok audits your app, so post manually (30 sec/day from your phone) or use a scheduler | The Creator Rewards Program only pays for videos **over 1 minute** and needs 10k followers. Use TikTok for **growth**, not ad money |
| **Instagram Reels** | Possible via the Meta Graph API, but setup is heavy. Use a scheduler instead | Little direct pay. Good for brand deals |
| **Facebook Reels** | Same scheduler | Content Monetization program (eligibility varies) |

**Easiest way to post everywhere:** a scheduler like **Metricool** or **Buffer** (both have free tiers). Each day, download the MP4 the workflow produced (GitHub → Actions → latest run → artifact) and schedule it to TikTok, Reels and Facebook in one go.

## 4. YouTube setup (one time, ~20 min)
1. Create the channel. Pick a name like "Mochi" or "Little Mochi". Use the same handle on TikTok and Instagram.
2. Go to https://console.cloud.google.com, create a project and enable **YouTube Data API v3**.
3. Under **OAuth consent screen**, choose External and add yourself as a test user. Then go to **Credentials → Create OAuth client ID → Desktop app** and copy the client ID and secret.
4. On your computer, inside this project, run `node scripts/get-youtube-token.mjs CLIENT_ID CLIENT_SECRET`. Log in with the channel's Google account and copy the refresh token.
5. In your GitHub repo, go to **Settings → Secrets → Actions** and add `YT_CLIENT_ID`, `YT_CLIENT_SECRET` and `YT_REFRESH_TOKEN`.
6. **Important:** Google locks videos uploaded by new, unverified API projects as **private**. Submit the free *"YouTube API Services Audit and Quota Extension"* form. Approval takes days to weeks. Until then, post manually or with the scheduler from section 3.
7. In the OAuth consent screen, **publish the app** ("In production"). Otherwise the refresh token expires after 7 days.

## 5. How the money actually works (honest numbers)

**Shorts ad revenue is small.** It typically pays about **$0.02–$0.10 per 1,000 views**, so 1 million views ≈ $20–$100. To qualify for the YouTube Partner Program you need:
- 1,000 subscribers **plus** 10M Shorts views in 90 days, for ad revenue, **or**
- 500 subscribers **plus** 3M Shorts views in 90 days, for the lower tier (memberships, Super Thanks).

The real money comes from **the character**, not the ads. In order:
1. **Stickers.** Sell a Mochi sticker pack on LINE Creators Market, plus free WhatsApp/Telegram packs as viral marketing.
2. **Merch.** Print-on-demand (Redbubble, Etsy + Printful) with no inventory: phone cases, mugs, hoodies. Later, a **plush** via Makeship (they make the plush and handle orders; you share revenue).
3. **Brand deals** start at around 10k followers, from cute brands such as stationery, snacks and apps.
4. **Long-form compilations.** Stitch 30 episodes into a 10-minute "Mochi Season 1" video. Long videos pay **10–50× more per view** than Shorts.
5. **Affiliate.** An Amazon storefront for "cute desk stuff Mochi likes".
6. **Licensing.** If Mochi gets big, other people pay to use the character.

**Realistic timeline:** months 1–3 are mostly $0 while you find what works. Most channels that make money posted consistently for 6+ months.

## 6. Rules that can get you demonetized (read this)
- **"Inauthentic / mass-produced content" policy.** YouTube won't pay channels that post near-identical template videos. That's why every episode has a *different story*, and why you should keep adding variety: new characters, new props, real reactions to comments.
- **"Made for kids".** Cute cartoons are often treated as kids' content, which means no comments, no personalized ads, much lower pay and legal (COPPA) rules. The episodes are written for **teens and adults** (Monday jokes, relatable humor), and uploads are marked *not made for kids*. Keep it that way: no toddler songs or "learn colors" content. If YouTube flags the channel as made for kids, don't fight it by lying. That's a legal issue.
- **Music:** only use the generated track or each platform's licensed in-app sounds. Never add popular songs to the file yourself.
- **Engagement-bait captions** ("comment X") are fine. Fake giveaways and misleading titles are not.

## 7. Daily routine (your part: ~5 min)
1. The workflow renders and uploads automatically at 16:07 UTC.
2. You schedule the same MP4 to TikTok, Reels and Facebook (Metricool/Buffer).
3. Once a week, check which episodes got the most views and tell Claude ("more like 007"). Claude writes the next week's episodes based on what worked.
