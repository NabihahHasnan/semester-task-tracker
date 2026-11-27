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
