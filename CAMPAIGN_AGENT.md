# Clip-picking job for Claude (Content Rewards campaigns)

Goal: turn a brand's long video into short clips that pass the campaign brief and get views.
The GitHub workflow `campaigns.yml` downloads, transcribes and renders. Your job is to **pick the moments and write the hooks**.

For each folder in `campaigns/` whose `brief.json` has `"status": "active"`:

1. Read `brief.json`, especially `rules` (length, required tags, banned things) and `notes`.
2. Read `clips.json` and `done.json` so you never cut the same moment twice.
3. Read `transcripts/<source>.txt`. Each line is `[start-end s mm:ss] text`. If a source has no transcript yet,
   skip it: the workflow writes the transcript after it runs once.
4. Pick **5–8 new moments** per run. A good moment:
   - Stands alone: someone who never saw the show gets it. No "like I said before".
   - Opens on the strongest line within the first 2 seconds (start the cut on that line, not on filler).
   - Has a payoff: a surprising number, a strong opinion, a story with an ending, a funny reaction, an argument.
   - Is between `rules.minSeconds` and `rules.maxSeconds` long (default 20–45s). End on a full sentence.
5. Add each to `clips.json`:
   ```json
   {"id": "07", "source": "ep1", "start": 812.4, "end": 846.0,
    "hook": "He paid off $80K in ONE year",
    "title": "How he paid off $80K in one year",
    "caption": "The budget trick that changed everything 👀",
    "hashtags": ["#debtfree"], "layout": "blur"}
   ```
   - `hook`: 8 words or fewer, shown at the top. 1–2 words in CAPS get highlighted.
   - `title`: YouTube title. `caption`: post text (the disclosure and required tags are added automatically).
   - `layout`: `blur` (whole frame, blurred fill) or `crop` with `focusX` 0..1 when one speaker should fill the screen.
   Use the exact start/end seconds from the transcript. Ids are 2-digit, increasing.
6. Hooks: curiosity or a bold claim that the clip actually backs up. No clickbait the clip doesn't deliver,
   no made-up numbers, nothing the brief bans. Vary the hook style across clips.
7. Commit only `clips.json` changes and push to `main`. The workflow renders them and lists them in `done.json`.
