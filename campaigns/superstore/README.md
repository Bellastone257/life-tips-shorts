# Superstore campaign ($10 per approved post)

Brief: 1 vertical video, 15–45s, 9:16. Show the order arriving in WhatsApp. End with supersto.re.
Requirements: add https://supersto.re as the link in bio. Drafts need pre-approval before posting.

Videos: `SuperstoreAd` composition (`src/superstore/SuperstoreAd.tsx`), 24s, 6 versions in `ads.json`.
Render: `node scripts/campaign/render-ads.mjs superstore` → `out/campaigns/superstore/<id>.mp4` + `<id>.txt` caption.

Steps per video:
1. Submit the MP4 as a **draft** in the campaign (Submit clip) and wait for approval.
2. Once approved, post it on TikTok, Instagram and YouTube Shorts with the caption from the .txt file. Turn on TikTok's "Branded content" / Instagram's "Paid partnership" label.
3. Submit each post link. Never edit or delete it afterwards.
