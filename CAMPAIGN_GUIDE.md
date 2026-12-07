# Content Rewards: Samsung Galaxy Z Fold8 campaign

**The deal:** $2.00 per 1,000 views on TikTok and Instagram ($2 minimum, $500 maximum per clip).
Content Rewards takes a 10% fee. Example: one clip with 100k views = $200 − 10% = **$180**.
The budget is $15,000 and fills up as people get paid, so the sooner you post, the better.

## The rules (from the campaign brief)
- Use **only Samsung's own footage** (the Google Drive link under "Reference materials"). Don't add any other footage, music or logos.
- Put your **own text hook in the first 2 seconds**. The template shows it from the very first frame.
- Each clip must be **at least 15 seconds** long.
- The caption must contain **`Galaxy Z Fold8 Galaxy Z Fold8 Ultra`** plus **#Ad** and **#ExploreGalaxy**. It has to be in the caption itself, not in a comment.
- No explicit content. **Never say "Apple"** (the script also blocks "iPhone").

The render script checks the hook, the caption, the length, and banned words in the spoken audio. It skips any video that breaks a rule.

## Your workflow (about 10 min a day)

### 1. Make the videos (one click, about 15–60 min on GitHub's servers)
1. On the Content Rewards campaign page, open **Reference materials → drive.google.com** and copy that link.
   If Drive asks you to log in, the folder isn't public. Download the files and upload them to a Drive folder of your own, shared as "Anyone with the link".
2. On GitHub, open this repo → **Actions** → **Make campaign clips** → **Run workflow** → paste the link → **Run**.
3. When it turns green, open the run, scroll down to **Artifacts** and download **samsung-galaxy-foldable-videos**.
   Inside, each video has a matching `.txt` file with its caption. `POSTING.md` lists them all.

What the robot does:
1. Downloads Samsung's footage.
2. Auto-captions any speech.
3. Cuts each video into 15–45s clips at natural pauses. If the footage is landscape, it frames it for vertical with a blurred background.
4. Renders **3 versions per clip, each with a different hook**.
5. Writes a caption for each one that passes the rules check.

### 2. Post (on your phone)
- Post on **TikTok and Instagram** from the accounts you connected to Content Rewards. Paste the whole `.txt` caption.
- On TikTok, also turn on **"Content disclosure → Branded content"**. On Instagram, turn on the **paid partnership label** if the app offers it to you.
  The caption already has #Ad, and the platform's own label helps keep the post from being taken down.
- Spread the variants out: **2–3 posts a day per account**, different hooks, a few hours apart.
  Posting the same video several times on one account looks like spam to TikTok, and reach drops.
- Then press **Submit clip** on the campaign page with the post's link. Do it right after posting: views are usually only counted once the clip is submitted.

### 3. Do more of what works
After 2–3 days, look at which hooks got the most views. Put those first in `"hooks"` in
`campaigns/samsung-galaxy-foldable/campaign.json` (or ask Claude to write new ones based on the winners), then run the workflow again.
Already planned clips are reused, so a re-run only makes new hook versions.

## Fine-tuning (optional)
- `campaigns/samsung-galaxy-foldable/campaign.json`: hooks, caption templates, versions per clip (`variantsPerClip`), colour, banned words.
- `campaigns/samsung-galaxy-foldable/clips/<id>.json`: one file per clip. Change `startSec`/`endSec` to recut it,
  add `"hooks": ["…", "…"]` to give that clip its own hooks, or set `"fit": "cover"` to fill the screen instead of the blurred background.
- Preview in the editor: `npm install`, then `npm run studio` → composition **Clip**.
- Another campaign later: copy the folder to `campaigns/<new-name>/`, change `campaign.json`, and enter the new name in the workflow.

## Important
- Don't post these on the "Lia Explains" channel. An ad clip doesn't fit there and would hurt that channel's reach. Use separate accounts made for clipping.
- Payout is based on real views. Buying views or using bots breaks the Content Rewards terms and gets you banned without pay.
