# Life-tips Shorts with Lia: how it all works

## What happens every day (automatic)
1. **Claude (scheduled task)** researches recent psychology studies, writes a new ~30s lesson in `lessons/YYYY-MM-DD.json`
   (rotating formats: quiz, myth or fact, which one are you, try this now), checks it renders, and pushes it here.
   Instructions it follows: `DAILY_AGENT.md`.
2. **GitHub Actions** (`.github/workflows/daily.yml`) renders the video with Remotion, puts the MP4 in the
   **Releases → "videos"** page, and uploads it to YouTube (once the YouTube keys are added).
3. **You (optional, ~5 min/week):** download the new MP4s from Releases → "videos" and schedule them in Buffer for TikTok + Instagram.

## Project map
| Path | What |
|---|---|
| `src/lesson/Lia.tsx` | Lia, the teacher (moods, talking mouth, blinking, glasses) |
| `src/lesson/LessonVideo.tsx` | The video engine: hook, quiz card, countdown, reveal + confetti, tip cards, timer, outro |
| `src/lesson/types.ts` | The lesson format |
| `lessons/` | One JSON file per video |
| `scripts/make-audio.mjs` | Generates the music + sound effects (no copyright risk) |
| `scripts/upload-youtube.mjs`, `scripts/get-youtube-token.mjs` | YouTube upload |

Preview locally: `npm install`, then `npm run studio`.

## YouTube setup (one time, ~20 min)
1. https://console.cloud.google.com: create a project, then enable **YouTube Data API v3**.
2. **OAuth consent screen**: External, add yourself as a test user, then **publish the app** ("In production"). Otherwise the key stops working after 7 days.
3. **Credentials → Create OAuth client ID → Desktop app**: copy the client ID and secret.
4. On your computer, in this repo: `npm install`, then `node scripts/get-youtube-token.mjs CLIENT_ID CLIENT_SECRET`. Log in with the channel account and copy the refresh token.
5. GitHub repo: **Settings → Secrets and variables → Actions**. Add `YT_CLIENT_ID`, `YT_CLIENT_SECRET` and `YT_REFRESH_TOKEN`.
6. Google keeps uploads from new API projects **private** until you pass its free review:
   submit the "YouTube API Services Audit and Quota Extension" form. Until then, post the MP4 from Releases yourself (or via Buffer).

## Rules that keep the channel monetizable
- **No repetitive "template spam".** Every video has a different topic and the format rotates.
- **No made-up stats.** Every claim has a source in the description.
- **Not "made for kids".** The content is written for teens and adults.
- **Health topics** are general education; no diagnosing or medication advice.
