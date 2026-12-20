# Activity log: who did what

Format: date (Europe/Amsterdam) | actor | action | status. Newest at the bottom. Claude records its own actions only; ChatGPT and Massa entries are what Claude could verify from Drive or chat.

Rules in force: Drive is read-only for Claude (no upload, edit, rename, move or share) until Massa changes this in writing. Nothing goes to the live site without Massa saying "publish". Manuscript wording is only rewritten on Massa's explicit instruction.

| Date | Actor | Action | Status |
|---|---|---|---|
| 2026-12-18 | Claude | Built dev drafts Whiteout, Morning Sickness, DnD (non-canon), placeholders only | dev only |
| 2026-12-18 | Massa | Approved Morning Sickness section 03 wording change | applied on dev |
| 2026-12-18 | Claude | Split main-page PDF list; moved Enchanted Winter to Non-Canon Specials (on Massa's instruction) | live, on instruction |
| 2026-12-18 | Claude | Verified Book 12 Drive artwork: cover + 01-12 match inventory v3 SHA-256 (13 of 25 checked) | report only |
| 2026-12-18 | Claude | Integrated Morning Sickness cover + 01-08 on dev (Drive files marked "_approved") | dev only, 9 of 21 |
| 2026-12-18 23:32 | Massa | Approved the 9 Morning Sickness images present at that time | recorded in MORNING_SICKNESS_APPROVALS.md |
| 2026-12-18 23:46 | Massa | Enchanted Winter draft to be removed from dev | done by Claude |
| 2026-12-19 05:14 | Massa | Instructed Claude to execute the Master Manuscript Revision brief, starting with Book 16; considering granting Drive write permission | Drive still read-only |
| 2026-12-19 | Claude | Rewrote Book 16 manuscript v2 to v3 (26 sections, titles added) from Drive manuscript_v2.txt (id 1qTe6Jz4-zdWjwrY5B883z9NjoQEblHU4). Delivered as file, not saved to Drive | awaiting Massa review; not approved |
| 2026-12-19 05:19 | Massa | Said Claude now has Drive write permission (for the activity log) | Claude found the connector only offers metadata edit and copy, no tool to create or upload file content, so nothing was written to Drive |
| 2026-12-19 | Claude | Rewrote Book 17 manuscript v1 to v2 (26 sections, titles added) from Drive manuscript_v1.txt (id 1gVps8Y7kz71fbFNdwE_NyUTtpVEYLdbU). Delivered as Book_17_manuscript_v2.md in chat, not saved to Drive | awaiting Massa review; not approved |
| 2026-12-19 | Claude | Rewrote Book 18 manuscript v2 to v3 (24 sections, titles added) from Drive manuscript_v2.txt (id 1_PG-hnXAjgf7Wuie3uctQLKqRwdcDYGu). Delivered as Book_18_manuscript_v3.md in chat, not saved to Drive | awaiting Massa review; not approved |
| 2026-12-19 | Claude | Rewrote Book 19 manuscript v2 to v3 (24 sections, titles added) from Drive manuscript_v2.txt (id 1bzLs918VDDZGcjEaGZjunJqiAeHaYvKJ). Delivered as Book_19_manuscript_v3.md in chat, not saved to Drive | awaiting Massa review; not approved |
| 2026-12-19 | Claude | Rewrote Book 20 manuscript v2 to v3 (40 sections, titles added) from Drive manuscript_v2.txt (id 19Wifn34cbiuas-Yxxa9G6Js--70sNG00). Delivered as Book_20_manuscript_v3.md in chat, not saved to Drive | awaiting Massa review; not approved |
| 2026-12-19 | Claude | Verify only: read Book 13 v3, Book 14 v4 and Book 15 v4 (Handoff copies, ids 1ZBDmqKPj7PgSSqvTzVI2PQCP6uTjZEiQ, 14zHjRHkGHQeUYAccAUEINguOuuikAf1c, 1UOTSQjx8seQGVcdXLJyO6uFo4wawHmx-). No text changed. Finding: no chapter titles in any of the three | report to Massa; nothing rewritten |
| 2026-12-19 | Claude | Posted new manuscripts to DEV: draft16 (v3), draft17 (v2), draft18 (v3), draft19 (v3), draft20 (v3) with section titles; placeholder illustrations kept; dev only, not live. Audio scripts script-draft16..20.json still match the OLD text | for Massa review; not approved |
| 2026-12-19 | Claude | Books 13, 14, 15: added section titles (text unchanged vs Drive Book_13 v3, Book_14 v4, Book_15 v4) as Book_13_manuscript_v3b.md, Book_14_manuscript_v4b.md, Book_15_manuscript_v4b.md (delivered in chat, not in Drive). DEV draft13-15 updated to current Drive text plus titles; placeholder figures kept | FOR REVIEW; not approved |
| 2026-12-19 | Claude | DEV home: added block "All manuscripts by category" (Canon books 1-20, Holiday and seasonal specials, Non-canon specials) with sections, word count and status per manuscript, linking to each dev page | for Massa review |
| 2026-12-19 | Claude | DEV only: dev home blocks collapsible (state remembered, Open all/Close all); dev reader (dev/reader.js, now used by all dev pages): per-book resume position (cx-posmap) and go-to-page input (tap the page counter). Live assets/reader.js untouched | for Massa review; main version waits for explicit go |
| 2026-12-19 | Claude | PUBLISHED to live on Massa explicit instruction ("Publish reader"): assets/reader.js now has go-to-page (tap the page counter) and per-book resume position. All 15 live read pages tested at 390/1280 px, no errors. Rollback: revert this commit | PUBLISHED |
| 2026-12-20 | Claude | Fix in live + dev reader: go-to-page input no longer closes when the phone keyboard opens (layout/resize is paused while typing). Tested with a simulated keyboard resize on read/book11 and dev/draft16 | PUBLISHED (bug fix to the reader published on 19 Dec) |
| 2026-12-20 | Claude | Morning Sickness: placed approved scenes 09-19 and epilogue on dev (hashes checked against the Drive handoff, WebP 82); dev home status now 21 of 21 | DEV only; not published; waiting for explicit "publish" |
| 2026-12-20 | Claude | PUBLISHED to live on Massa explicit instruction ("Publish it"): Morning Sickness special now at read/morning-sickness.html, card in Non-Canon Specials on the home page (NEW badge moved from Enchanted Winter), added to the book selector. Removed from the dev page the same change (dev copy and images). PDF not generated yet. Rollback: revert this commit | PUBLISHED |
| 2026-12-20 | Claude | PUBLISHED to live on Massa explicit instruction: home page now has a "New" section at the top holding the books with the NEW banner (Morning Sickness, Book 12). Standing rule: when a new release arrives, the previously bannered ones move back into their own category in the same change. Replaces the earlier "newest book outside a group" layout. Rollback: revert this commit | PUBLISHED |
| 2026-12-20 | CLAUDE | Book 13: 23 approved illustrations (cover + 22 scenes) placed on DEV only. SHA-256 of all 23 Drive PNGs matched handoff inventory. Converted to webp, cover in header.title, scene images at paragraph midpoint (scene 26 split mid-paragraph; only one paragraph, flagged as layout exception). Not live. | Done (dev) |
| 2026-12-20 | Claude | Book 14 renamed on DEV to "Board Games, Betrayals, and Broken Alliances" (was "Dice, Deception, and Domestic Warfare"): draft14 page, dev home and timeline | DEV only; not published |
