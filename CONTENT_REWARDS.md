# Making money with Content Rewards clips

Content Rewards (contentrewards.com, formerly part of Whop) pays per 1,000 views on clips you post for a brand.
In late 2026 the typical rate is **about $1 per 1,000 views** (usually $0.50–$3). Each campaign sets a minimum
payout per clip (often $2, which means about 2,000 views) and a maximum per clip. Clips are reviewed against the brief,
and payouts come about every 10 days. Earnings depend on views, so nothing here guarantees income.

## The workflow (about 10 minutes of your time per campaign batch)

| Step | Who | What |
|---|---|---|
| 1. Pick a campaign | **You** | Choose a **clipping** campaign (the brand gives long videos) with budget left and a CPM of $1 or more. Read the brief. |
| 2. Add it here | **You or Claude** | Copy `campaigns/_example/` to `campaigns/<name>/`. In `brief.json`, paste the source video links, the required tags and disclosure, and set `"status": "active"`. Push to `main`. |
| 3. Download + transcribe | GitHub Actions | `campaigns.yml` downloads the videos and writes `transcripts/*.txt`, with word timings. |
| 4. Pick moments + hooks | **Claude** | Follows `CAMPAIGN_AGENT.md`: picks 5–8 moments, writes hooks and captions into `clips.json`, pushes. |
| 5. Render | GitHub Actions | Cuts each moment, makes it 9:16, adds the hook, word-by-word captions and the handle. Files go to **Releases → "clips-&lt;name&gt;"**, and the ready-to-paste caption goes into `done.json`. |
| 6. Post + submit | **You** | Post each MP4 with its caption, then paste the post link into the campaign on Content Rewards **right away**. Set `"submitted": true` in `done.json`. |

Fastest way to do step 6 on your phone: open the Releases page, download, post in the TikTok/IG/YT app, copy the link, and submit it.

## Optional: auto-post through Buffer
In `brief.json`, set `"post": {"auto": true, "bufferChannels": ["exact channel name in Buffer"]}`.
Only those channels get campaign clips, so **Lia's channels never get them**. You still submit the links yourself.
Content Rewards has no public API for submissions, and some guides say a link must be submitted soon after posting,
so check that the timing works for you before you turn this on.

## Rules that keep you paid
- **Disclosure first:** every caption starts with the brief's disclosure (default `#ad`). Also turn on TikTok's
  "Branded content" toggle and Instagram's "Paid partnership" label when you post.
- **Use a separate account per niche** (for example one "podcast clips" page). Don't post brand clips on the Lia channels.
  Link the account inside the Content Rewards app, not only in Whop.
- **Never edit or delete a post after submitting it**, and never buy views or use bots. Either one gets the clip rejected or the account banned.
- **Only clip real source footage the brand gave you.** That counts as normal clipping. Many briefs ban fully AI-made videos and AI voices.
- **Music:** don't add copyrighted songs. The template uses only the source audio.
- Follow the brief exactly (tags, mentions, length, language). A clip that misses one rule earns $0.

## What makes clips earn
- A strong first 2 seconds (the hook text plus a cut that starts on the best line).
- Volume: 3–5 clips a day per account, spread across many moments, because each clip is capped.
- Bigger campaigns with a lot of budget left. Stop a campaign when its budget runs out (`"status": "paused"`).

## Commands
- Render locally: `node scripts/campaign/run.mjs <name> --no-publish` (outputs go to `out/campaigns/<name>/`)
- Preview the template: `npm run studio`, then the **Clip** composition.
- Run in GitHub: Actions → "Content Rewards clips" → Run workflow.
- Source links supported: Google Drive files (public link), direct MP4 links, and YouTube/Twitch/Kick/TikTok links through yt-dlp.
  YouTube sometimes blocks GitHub's servers. If a YouTube download fails, put the file in Google Drive and use that link.
