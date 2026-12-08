# Semester Hub

A Notion-inspired personal workspace for managing university studies, projects, revision materials and everyday thoughts. Built with React, Vite and Supabase, with a responsive interface, pastel colours and dark mode.

**[Open Semester Hub](https://nabihahhasnan.github.io/semester-task-tracker/)**

![React](https://img.shields.io/badge/React-19-7470A9) ![Supabase](https://img.shields.io/badge/Database-Supabase-7FAD91) ![GitHub Pages](https://img.shields.io/badge/Hosting-GitHub%20Pages-E7C874)

## Contents

- [Features](#features)
- [Brain Dump](#brain-dump)
- [Technology and storage](#technology-and-storage)
- [Getting started](#getting-started)
- [Deployment](#deployment)
- [Backup and archive](#backup-and-archive)
- [Project structure](#project-structure)
- [Maintenance](#maintenance)
- [Current limitations](#current-limitations)

## Features

| Workspace | Capabilities |
| --- | --- |
| Dashboard | Semester overview, current week, weekly progress, deadlines and task statistics |
| Task Tracker | Editable tasks, inline status updates, priorities, attachments, links, filters, sorting, column visibility and CSV export |
| All Courses | Course codes, colour tags, lecturer details, contacts, credits, grades and remarks |
| Group Projects | Documentation links, checklists, milestones, meeting logs and rubric files |
| Resources / Materials | Custom folders, study progress, answer attachments, attempt history, file search, duplicate-name checks and bulk actions |
| Exam Mode | Exam countdown, calendar, preparation checklist and revision progress |
| Brain Dump | Global inbox for academic, work and personal thoughts, with dynamic categories and subtasks |
| Custom Pages | Nested pages with notes, tables, links, certificates, checklists, calendar and gallery templates |
| Workspace Settings | Themes, quick links, semester archiving, compression and backup tools |

### Academic workflow
<img width="1891" height="837" alt="image" src="https://github.com/user-attachments/assets/6067267c-f28e-4a91-84fd-44424ed32049" />

**Semesters:** Set the semester name, start date and total weeks (1–52). The current week is calculated using the Monday of the start-date week and the device's local date. Switch between semesters without mixing their academic records.

**Tasks:** Create, edit and delete tasks. The tracker includes week, course code, due date, task type, status, replied, task name, priority, attachments, description and overdue status. Filter any column, switch between all tasks, course groups, status groups, checklist and calendar/agenda views, or export filtered records as CSV. Completed tasks are not marked overdue.

**Group Projects:** Select projects by course code. Manage documentation, progress checklists, deadlines, meetings and rubric uploads in separate sections. Preview or download files and edit or delete records.

**Resources:** Keep the default table compact with selection, course, file name, status, size and icon actions. Optional columns expose additional properties. Folder templates adapt to different study materials:

| Folder | Additional tracking |
| --- | --- |
| Questions | Exam session, answers, marking schemes, marks and attempt history |
| Lab Notes | Week, solutions, reference files and submission status |
| Notes | Week, chapter and study status |
| eBook | Author and reading progress |
| Others / custom folders | General materials or a chosen template |

Duplicate-name checks are scoped to the upload destination; identical filenames can still be used for different courses or folders. Answer uploads are optional. Column preferences are stored locally, not synchronized between devices.

## Brain Dump

A workspace-level inbox for capturing thoughts without requiring a semester, course or deadline. Open **Brain Dump** in the sidebar or use the brain icon in the top bar for quick capture from another page.

### Capture and categorize

Enter one thought per line, with an optional trailing category:

```text
Update station data @WORK
Revise Chapter 5 @STUDY
Buy groceries @HOME
Renew road tax @CAR
Research business ideas @BUSINESS
```

- New tags automatically create categories; no code or database change is required.
- Tags are case-insensitive and may contain letters, numbers, underscores or hyphens. A space after `@` is accepted.
- Entries without a tag remain uncategorized.
- Create, rename, recolour, change icons, archive, restore or delete categories. Renaming preserves their associated entries; deleting a category leaves its thoughts intact as uncategorized. Reusing an archived tag restores it.

### Organize and review

| View | Purpose |
| --- | --- |
| List | Notebook-style checklist (default) |
| Board | Not started, In progress, Waiting and Completed groups |
| Category | Group thoughts by their assigned tags |
| Daily Journal | Group thoughts by capture date |

Search entries, filter categories, hide completed items and view archived thoughts. Pin, edit, complete, archive, restore or permanently delete individual entries. Completion dates are recorded automatically. Optional edit fields include priority, due date, remarks, links and editable subtasks.

Convert a saved thought into a semester task or a group project checklist item. Conversion copies the saved details and keeps the original thought; subsequent edits are independent. Save changes before converting.

Brain Dump is independent of semesters. Academic semester archives do not remove personal thoughts. Export entries and categories as JSON or entries as CSV; full workspace JSON also includes Brain Dump metadata.

## Technology and storage

| Component | Technology / location |
| --- | --- |
| Frontend | React 19, Vite 6 |
| Icons | Lucide React |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth (email and password) |
| Files | Private `semester-attachments` Supabase Storage bucket |
| ZIP exports | JSZip |
| Hosting | GitHub Pages via GitHub Actions |

Supabase stores account-owned semesters, courses, tasks, pages, attachments and workspace items. Brain Dump uses `workspace_items` with `brain_entry` and `brain_category` kinds, scope `brain-dump` and JSON payloads. Row-level security (RLS) protects records by account. Private files use signed links. The base bucket configuration limits each upload to 10 MB.

GitHub Pages hosts only the frontend. Without Supabase environment variables, the application runs in temporary preview mode with fictional data; changes are lost on reload. Permanent storage requires Supabase. The application does not store data in Google Drive.

## Getting started

### 1. Prerequisites

- Node.js 22 (recommended, matching the deployment workflow) and npm.
- A Supabase project and GitHub repository.

### 2. Configure Supabase

For a **new installation**, run the following SQL files in the Supabase SQL Editor, in order:

1. [`supabase/schema.sql`](supabase/schema.sql) — base tables, policies and private storage bucket.
2. [`supabase/migration-v2.sql`](supabase/migration-v2.sql) — additional course/page fields and `workspace_items`.
3. [`supabase/migration-archive.sql`](supabase/migration-archive.sql) — compression and archive metadata.

For an **existing installation**, back up data and apply only outstanding migrations. Do not rerun the base schema on a working database. Brain Dump and the Resources UI updates require no additional migration after these are applied.

Enable email authentication in Supabase and configure the email confirmation policy. Obtain the project URL and public publishable (or legacy anon) key from the project settings.

### 3. Configure the local environment

From the repository root in Windows PowerShell:

```powershell
npm.cmd install
Copy-Item .env.example .env
```

Only copy the example if `.env` does not already exist. Edit `.env`:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
```

Never use a service-role or secret key in the frontend. Public configuration is included in the compiled JavaScript; security depends on authentication and RLS, not hiding the anon key. Keep `.env` out of Git.

### 4. Run locally

```powershell
npm.cmd run dev
```

Open the URL displayed in the terminal, normally `http://localhost:5173/`. Sign in, configure a semester and add courses and tasks. On macOS/Linux, use `npm` instead of `npm.cmd`.

## Deployment

The workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds and deploys the application when changes are pushed to `main`.

### One-time configuration

1. In GitHub repository settings, open **Secrets and variables → Actions** and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Under **Settings → Pages**, select **GitHub Actions** as the deployment source.
3. In Supabase **Authentication → URL Configuration**, set the Site URL to the deployed website and allow the appropriate redirect URLs, including localhost for local testing.

The Vite base path is configured automatically for GitHub Actions. The live site is [Semester Hub](https://nabihahhasnan.github.io/semester-task-tracker/).

### Publish updates

```powershell
npm.cmd run build
git status
git add .
git diff --cached --name-only
git commit -m "Describe your changes"
git push origin main
```

Review staged files before committing. Exclude `.env`, `node_modules`, `dist`, private exports and credentials. Check [GitHub Actions](https://github.com/nabihahhasnan/semester-task-tracker/actions) for successful deployment, then refresh the live site. Deploying frontend changes does not reset Supabase data.

## Backup and archive

| Export | Contents |
| --- | --- |
| Task CSV | Filtered task records |
| Brain Dump CSV / JSON | Thoughts, and categories in JSON |
| Workspace JSON | Metadata, including global Brain Dump records; not file contents |
| Semester ZIP | Academic records and included uploaded files, organized for offline backup |

Optional compression is lossless and used only when the result is smaller. Semester-only exports exclude global Brain Dump records. Verify downloaded ZIP contents before clearing archived cloud files. Store exports securely because they may contain private information. Full automated backup restoration is not implemented.

## Project structure

```text
semester-task-tracker/
├── .github/workflows/deploy.yml
├── public/
├── src/
│   ├── App.jsx                 # Application, navigation, tasks and authentication
│   ├── Archive.jsx             # Backups, compression and storage cleanup
│   ├── BrainDump.jsx           # Global inbox and quick capture
│   ├── Projects.jsx            # Group Projects and Resources
│   ├── V2.jsx                  # Courses, exams, settings and page templates
│   ├── lib.js                  # Supabase client and shared utilities
│   ├── main.jsx                # React entry point
│   ├── styles.css              # Shared and Brain Dump styles
│   ├── project-layout.css      # Group Projects and Resources layout
│   └── resources-v2.css        # Resource tracker styles
├── supabase/
│   ├── schema.sql
│   ├── migration-v2.sql
│   └── migration-archive.sql
├── .env.example
├── .gitignore
├── index.html
├── LICENSE
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

This README consolidates setup and upgrade documentation into one file.

## Maintenance

### Common issues

| Issue | Resolution |
| --- | --- |
| `vite` is not recognized | Run `npm.cmd install` in the repository root, then restart the development server. |
| PowerShell blocks `npm.ps1` | Use `npm.cmd` commands. |
| Missing `compression` column | Apply `supabase/migration-archive.sql`, then reload the schema cache. |
| Changes disappear after refresh | Check Supabase configuration and whether the app is in preview mode. |
| Sign-in redirects fail | Verify the Supabase Site URL and allowed redirect URLs. |
| Live site shows an older version | Check GitHub Actions deployment and hard-refresh the browser. |

To reload the PostgREST schema cache after applying a migration, run in the Supabase SQL Editor:

```sql
NOTIFY pgrst, 'reload schema';
```

### Before releasing an update

- Preserve `.env`, `.git`, existing migrations and any local customizations.
- Test authentication, task editing, attachments, Group Projects and Resources, including duplicate upload checks.
- Test Brain Dump capture, new tags, case-insensitive reuse, category management, subtasks, views, conversion, archive/restore and refresh persistence.
- Verify exports, mobile layout and dark mode. Use disposable entries for deletion and storage-cleanup tests.
- Run `npm.cmd run build` before committing. The existing `check` script references ESLint, which is not installed by the supplied dependencies.

## Current limitations

- **Brain Dump:** One trailing category and one level of subtasks; board view is not drag-and-drop. Bulk capture and conversion are sequential operations. Concurrent edits are last-write-wins, and simultaneous category creation may create duplicates. No automatic handwritten notebook import.
- **Resources:** Duplicate detection checks names, not file contents. Simultaneous uploads may bypass the check. Resized column widths are not persisted. Advanced per-column filters and file replacement preserving study history are not implemented.
- **Workspace:** Notes are plain text; calendars use agenda or dated-list views. Advanced CSV import, bulk task editing, saved task views, drag-and-drop ordering, academic break adjustment, recycle bin, relational page columns, slash commands and per-paper exam countdowns are not implemented.
- **Storage:** Metadata exports do not contain original files. Cancelled uploads or deleted certificate rows may leave unreferenced storage objects. Inspect before manual cleanup.
- **Collaboration:** Designed for individual accounts, not real-time collaborative editing.

## License

[MIT License](LICENSE).
