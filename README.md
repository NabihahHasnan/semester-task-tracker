# Semester Hub ✳

A Notion-inspired academic dashboard: React + Vite (frontend), Supabase (cloud database, login, private file storage), and GitHub Pages (free static site hosting).

![Architecture](https://img.shields.io/badge/React-Vite-7470A9) ![Storage](https://img.shields.io/badge/Cloud-Supabase-7FAD91) ![Deployment](https://img.shields.io/badge/Hosting-GitHub%20Pages-E7C874)

## Features

- Sidebar navigation with new pages and unlimited nested subpages
- Open straight into a semester dashboard and switch semesters easily
- Breadcrumb navigation: `Semesters > Semester 5 > Task Tracker`
- Automatic current week, editable semester start date and total weeks
- Dashboard cards: total, completed, due in 7 days, overdue
- Tasks database: **Week, Course code, Due date, Task type, Status, Replied, Task name, Priority, Attach file, Description, Past due**
- Filtering for **all 11 columns**, sorting, searchable tasks, show/hide columns
- Tasks can be created, edited, deleted; status and replied can be edited inline
- Five database views: All tasks, By course, By status, Checklist, Agenda/Calendar
- Course CRUD, colour tags, notes pages, private attachments and external links
- CSV export, responsive layout, email-password authentication
- Row-level security: each account sees only its own data

**Important:** The app shows a **preview mode with temporary demonstration data** when no Supabase environment variables are configured. Preview changes will be lost on reload. Supabase is required for permanent storage. Nothing is saved in Google Drive or a local file database.

## 1 — Create a Supabase project

1. Create a free Supabase project at https://supabase.com/dashboard.
2. Open your project → **SQL Editor** → **New query**.
3. Copy the entire contents of **[`supabase/schema.sql`](supabase/schema.sql)**, paste it into the SQL Editor, and click **Run**. This creates the private Postgres tables, policies and `semester-attachments` bucket.
4. Find your **Project URL** and **publishable key** (or legacy **anon** key) in **Project Settings → API Keys**.
5. Use the public publishable/anon key only. **Do not use the service_role/secret key anywhere in a browser or GitHub Actions build.**
6. In Supabase, under **Authentication → Providers → Email**, enable email sign-in. Set your preferred email confirmation policy. New signups may need to confirm their email.

### What lives where?

| Item | Location |
|---|---|
| Site source and compiled frontend | GitHub repository / GitHub Pages |
| Semesters, courses, tasks and notes | Supabase PostgreSQL |
| Uploaded PDF, images, etc. | Private Supabase Storage bucket |
| Accounts/password handling | Supabase Auth |
| Session token for signed-in browser | Supabase Auth browser session |

Uploads are capped at **10 MB each** by the SQL bucket setup. You can change this later.

## 2 — Try it on your computer (optional)

Requires Node.js 20.19+ or 22.12+ and npm.

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, instead of `cp`, you can use:

```powershell
Copy-Item .env.example .env
```

Edit `.env` with your real values:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
```

Visit `http://localhost:5173`. **`.env` is gitignored**. Without configuring `.env`, the app works in temporary preview mode.

## 3 — Publish to GitHub Pages (no computer hosting required)

1. On github.com create a repository, e.g. `semester-hub`.
2. Upload **all files and folders inside this project**, including `.github/workflows/deploy.yml`. Do not upload `node_modules`, `dist`, or `.env`. Alternatively use Git commands:

   ```bash
   git init
   git add .
   git commit -m "Create Semester Hub"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/semester-hub.git
   git push -u origin main
   ```

3. In your repository, open **Settings → Secrets and variables → Actions → New repository secret**. Add both of these:

   | Secret name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | Supabase Project URL |
   | `VITE_SUPABASE_ANON_KEY` | Supabase publishable/anon key |

   They are *public frontend configuration*, not server secrets, and are intentionally included in the deployed JS. Data access is protected by RLS and Auth, **not** by hiding the anon key.

4. Under **Settings → Pages → Build and deployment**, choose **Source: GitHub Actions**.
5. Open **Actions → Deploy Semester Hub to GitHub Pages**. It runs automatically when you push to `main` (or use **Run workflow**).
6. The website will be:

   `https://YOUR-USERNAME.github.io/semester-hub/`

   If your repository itself is `YOUR-USERNAME.github.io`, the URL is simply `https://YOUR-USERNAME.github.io/`. `vite.config.js` chooses the correct `base` automatically in GitHub Actions.

7. In Supabase, go to **Authentication → URL Configuration**. Set **Site URL** to your actual GitHub Pages URL and add it to **Redirect URLs** (and `http://localhost:5173` if testing locally). This is especially important for email confirmation and password-reset emails.
8. Open your live site and create your account. An empty **My Semester** dashboard is created automatically. Set the semester start date and add courses/tasks.

**To publish later changes:** commit/push to `main` again; GitHub Actions rebuilds the site automatically. Your existing Supabase data remains intact.

## 4 — How to use the app

- **Semester settings**: edit semester name, start date and 1–52 total weeks. Current week is computed from your device's local date and the Monday of the start-date week; it updates while the page is open.
- **Navigation**: click `+` beside **MY PAGES** to add a page. Hover a page and click `+` to add a subpage. Open a page, write notes and click **Save**.
- **Tasks**: click **New task**, set fields and save. Open the saved task to upload files or attach links.
- **Filters**: click the funnel icon above the table or the funnel beside any header. Every column has a matching filter, including date range, attachments and overdue status.
- **Views**: switch All tasks / By course / By status / Checklist / Calendar. (Calendar is a date-grouped agenda, not a monthly grid.)
- **Export**: click the download icon above the table to export the currently filtered tasks to a UTF-8 CSV file.
- **Past due**: calculated from the task due date in your current local timezone. Completed tasks are never marked overdue.

## Notes / limitations

- GitHub Pages hosts the React *frontend only*. Supabase is required for persistent data and uploads.
- The included sample tasks in preview mode are fictional, for demonstration only. They are **not uploaded** to a new Supabase account.
- Uploaded files are **private**, with a signed download link generated only when you open a file. File access is checked using the account's user ID.
- The SQL setup has row-level security on every data table, owner-only bucket rules, and checks for cross-account references.
- For a first version, notes pages are plain text (no Notion rich-text blocks yet), navigation has no drag-and-drop sorting, and Calendar uses an agenda view.
- The app is intended for individual accounts, not multi-user real-time collaborative editing.
- GitHub Pages is publicly accessible even if your data is private; do not place private data in the source repository.

## Workspace upgrades and maintenance

For an existing installation, retain your `.git` directory, `.env`, Supabase project, and GitHub Actions secrets. Back up your data before an upgrade. Do not rerun the original schema on a working database. If not already applied, run `supabase/migration-v2.sql` and then `supabase/migration-archive.sql` in the Supabase SQL Editor. Both are additive. For a fresh installation, run the base schema followed by both migrations. The archive migration adds the attachment compression and archive metadata columns; if an attachment upload reports a missing `compression` column, apply that migration and reload the PostgREST schema (`NOTIFY pgrst, 'reload schema';`).

### Project structure

| Path | Purpose |
|---|---|
| `src/App.jsx` | Main application, navigation, tasks and authentication |
| `src/lib.js` | Supabase client, database helpers and date utilities |
| `src/V2.jsx` | Workspace settings, course master list, exam and page templates |
| `src/Projects.jsx` | Group projects and study resources |
| `src/BrainDump.jsx` | Global Brain Dump and quick capture |
| `src/Archive.jsx` | Compression, file exports and storage cleanup |
| `src/styles.css` | Shared application and Brain Dump styles |
| `src/project-layout.css`, `src/resources-v2.css` | Existing project and resource styles |
| `supabase/` | Base schema and additive migrations |
| `.github/workflows/deploy.yml` | GitHub Pages deployment |
| `README.md` | The single consolidated documentation file |

The earlier Malay setup guide and V2 upgrade guide have been consolidated here in English. Their setup steps are covered in sections 1–4 above. For Windows PowerShell, use `npm.cmd ci`, `npm.cmd run dev`, and `npm.cmd run build` if the PowerShell execution policy blocks `npm.ps1`. Create `.env` manually using the example values above if a copy is unavailable. Never commit `.env`, real user data, or secret/service-role keys.

### Existing workspace features

The V2 upgrade adds course contact/grade fields, an exam countdown and calendar, preparation checklist, pinned quick links, page templates (notes, tables, links, certificates, checklists, calendar and gallery), weekly progress, theme settings, archive/restore and metadata backups. Course semester relationships are retained. Group Projects includes documentation, checklists, milestones, meeting updates and rubric files. Resources supports folder templates, study status, optional answer attachments, attempt history, sorting, column visibility, duplicate-name checks and bulk actions. Existing ZIP and JSON exports are managed in Workspace settings. Preview mode changes remain temporary. Compression is optional, lossless and only used when smaller; file contents are not included in metadata-only JSON. Existing data is never reset as part of this update.

## Brain Dump

Brain Dump is a workspace-level inbox for personal, work and academic thoughts, independent of semester selection. Open **Brain Dump** in the sidebar, or click the brain icon in the top bar for quick capture from any page.

### Quick capture and categories

Type one thought per line. A trailing `@CATEGORY` is recognised automatically; a space after `@` is optional but the tag must be one word (letters, numbers, underscores or hyphens). Examples:

```text
Update station data @LOKA
Revise Chapter 5 @STUDY
Buy groceries @HOME
Renew road tax @CAR
Research business ideas @BUSINESS
```

Tags are case-insensitive, and a new tag creates a new pastel category without a code or database change. Entries without a tag are uncategorized. Category management allows creating, renaming, recolouring, choosing an icon, archiving, restoring and deleting categories. Renaming uses a stable category ID, so existing thoughts follow the new name. Deleting a category leaves its thoughts intact and displays them as uncategorized. Reusing an archived tag during capture restores that category. Categories are not hard-coded.

### Organise and review

- List (default), Board (status groups), Category and Daily journal views use the same records.
- Search title, notes, links, category and subtasks; filter by category, hide completed entries or view archived entries.
- Mark a thought Not started, In progress, Waiting or Completed. Completion date is recorded automatically. Pin important thoughts, edit or archive them, restore archived thoughts, or permanently delete with confirmation.
- The Edit panel contains optional priority, due date, remarks, related links and a collapsible checklist of editable subtasks. No extra properties are required during capture. Subtask completion is independent of the parent status.
- Convert a saved thought to a semester task or a selected group project's checklist. Choose an active semester and optionally a course for a task. Conversion copies the saved title and details, retains the original thought, and does not continuously synchronise changes. Save edits before converting. Deleting a thought does not delete converted tasks.
- Export all Brain Dump entries and categories as JSON, or entries as CSV. These contain private text; store exports securely. The existing full workspace JSON export also includes Brain Dump metadata. Semester-only exports do not include these global entries.

### Storage and privacy

Brain Dump uses existing `public.workspace_items` records with kinds `brain_entry` and `brain_category`, scope `brain-dump`, and JSON payloads. It uses the existing account-owned RLS policy. No additional Brain Dump migration, storage bucket or dependency is required after the V2 migration. Supabase saves successful changes across refreshes and devices; live multi-device editing and transactional multi-line capture are not implemented. Preview mode does not persist across reloads. Archived categories and entries remain in the database. Brain Dump does not upload files; related links are stored as text.

### Verification after upgrading

1. In the existing repository, merge the updated `src` files and this README. Preserve `.env`, `.git`, and any newer local customisations. Remove the two superseded guides only after confirming this documentation is retained.
2. Run `npm.cmd run dev`. Test single and multi-line capture with a new tag, case-insensitive reuse, rename, recolour, archive, restore, deletion and refresh persistence. Test subtasks, all four views, filtering, CSV/JSON export and quick capture on another page.
3. Convert disposable entries to a semester task and a group project checklist; verify both destinations and ensure repeat conversion does not create a duplicate in the same destination. Verify original entries remain.
4. Regression-test authentication, existing tasks and attachments, Resources duplicate checks, Group Projects, Exam Mode, archive exports, mobile view and dark mode.
5. Run `npm.cmd run build`. Only after successful testing, commit and push to deploy. No GitHub or Supabase credentials need to change.

### Known limitations

Brain Dump supports a single trailing category and one level of subtasks, not arbitrary nested blocks. Board columns are status groups, not drag-and-drop. Concurrent edits use the existing workspace store's last-write-wins behaviour; simultaneous creation of the same category on separate devices can create duplicates. Bulk capture and conversion are sequential operations rather than transactions. A failed bulk capture retains the unsaved lines for retry. The original notes pages remain untouched, including any user-created Brain Dump pages. No automatic import of notebook images is performed. Existing V2 limitations remain: notes are plain text, custom calendar pages are dated lists, and metadata export is not a complete file backup. Do not clear cloud files without verifying a downloaded ZIP.

### Additional inherited V2 limitations

The existing workspace is not a complete Notion clone. Advanced CSV task import, drag-and-drop ordering, bulk task editing, saved task views, academic break adjustment, full backup restoration, a recycle bin, relation/multi-select/file columns, slash commands, and per-paper exam countdowns are not implemented by the earlier V2 upgrade. Certificate files use the existing private bucket; cancelled uploads or deleted certificate rows can leave unreferenced objects, so inspect Storage carefully before manual removal. Built-in quick links are defined in source; custom links can be added and unpinned. The existing `check` npm script references ESLint but ESLint is not included as a dependency; use the production build to validate this version.
