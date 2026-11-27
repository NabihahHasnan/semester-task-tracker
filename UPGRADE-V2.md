# Semester Hub V2 — upgrade existing installation

1. Keep the existing Git repository, `.env`, and Supabase project. Export existing data if possible before changing the schema. Do not run the original schema again.
2. Supabase SQL Editor > New query: paste all of `supabase/migration-v2.sql` and Run. The migration is additive and transaction-wrapped. Existing tables and rows are retained. Existing course status defaults to Currently taking; correct previous courses manually.
3. Copy the supplied `src` and `supabase` folders into your existing project, merging folders and replacing the supplied files. Do not delete your existing files. The ZIP has no `.env`, `.git` or node_modules.
4. In VS Code terminal: `npm.cmd run dev`. Sign in and test All Courses, Exam Mode, quick links, templates and an existing task. Then run `npm.cmd run build`.
5. If successful: `git add src supabase UPGRADE-V2.md`, `git commit -m "Upgrade Semester Hub V2"`, `git push origin main`. If you did not copy this guide into the repo, omit UPGRADE-V2.md from git add.
6. Existing GitHub Actions deploy automatically. No new API credentials or project required.

## Implemented
Master courses with lecturer fields, grades, contact and search/sort; per-semester exam schedule, live Malaysia-time countdown, checklist and animated dark switch; quick links and pinning; custom tables with basic typed properties, notes with Markdown insertion shortcuts, link collections, certificate uploads and gallery, checklist and date-based event table; colored clickable summary cards, sticky task name, weekly progress, compact layout, theme settings, archive/restore, JSON metadata export, limited task JSON import, tracked attachment usage estimate.

## Limitations / follow-up
No full browser or production build test was possible here. Notes are Markdown-style plain text, not a rich block editor. Custom calendar template is a dated table, not a month grid (exam calendar does have a grid). Advanced task CSV import, drag/drop reordering, bulk editing, saved views, academic break adjustment, full file backup/restore, full recycle bin, custom relation/multi-select/file columns, slash commands and per-paper countdowns are not implemented. Course semester cannot be changed after creation to preserve task relationships. Certificate upload uses existing private storage; canceled uploads/deleted certificate rows can leave unreferenced objects; remove those manually from Storage if needed. Default links are editable only by changing source; custom links can be added/unpinned. Do not treat export as a complete backup of files. Existing login and task features remain from V1.
