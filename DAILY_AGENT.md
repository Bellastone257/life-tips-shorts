# Daily job for Claude (runs once a day)

Goal: publish ONE new ~30s psychology / life-tips lesson starring Lia, based on fresh, real research.

1. `npm ci`. Read `posted.json` and the last 14 files in `lessons/` so you never repeat a topic or format.
2. **Research (required, every day).** Use web search to find something recent and solid:
   recent peer-reviewed studies (last ~2 years), university press releases, APA / NIH / WHO pages.
   Prefer randomized trials and meta-analyses. Never use claims you cannot source. Keep 1–3 source links.
3. **Pick today's format** (rotate, never the same as yesterday): `quiz`, `myth` (label "MYTH or FACT?", answers ["MYTH","FACT"]),
   `which` ("Which one are you?", no `correct`, ask viewers to comment their letter), `try` (a guided exercise with a `timer` beat).
4. **Write `lessons/YYYY-MM-DD.json`** (schema: `src/lesson/types.ts`, example: the first lesson). Rules:
   - 26–32 seconds total. Hook ≤ 2s, spoken like a friend, no "Hi guys".
   - Never invent statistics ("90% of people…") unless a source says so. Be careful with health topics: no diagnosing, no medication advice; add "not medical advice" when relevant.
   - Words in CAPS get highlighted. Use 1–2 per line, not more.
   - Write for teens and adults (not kids). Description: a 1–2 line summary + sources + 4–6 hashtags.
5. Check it renders: `BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell node scripts/render.mjs <id>`, then look at 3–4 frames (ffmpeg) for overlapping/cut-off text.
6. Commit only the new lesson file and push to `main`. The GitHub workflow renders and uploads it.
7. Once a week (Mondays): also note in `NOTES.md` what topics/formats to try next.
