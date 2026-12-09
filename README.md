# FrameStudio — Dynamic Public Website & Admin Console

Dynamic Supabase-powered public studio website (`/`) paired with the mobile-first, role-restricted administration console (`/admin`) for **The Frame Studio** video shooting and production agency. Built with React, TypeScript, Vite, GSAP, Tailwind CSS, and Supabase (PostgreSQL, Auth, Storage, RLS, and Edge Functions).

---

## Project Structure

```text
├── .env.example
├── admin.html
├── index.html
├── metadata.json
├── package.json
├── vercel.json
├── vite.config.ts
├── public/assets/hero-cinema.jpg
├── supabase/
│   ├── functions/
│   │   ├── admin-enquiry-intake/index.ts
│   │   └── admin-provision/index.ts
│   └── migrations/
│       ├── 0001_initial_schema.sql
│       ├── 0002_rls_and_security.sql
│       ├── 0003_storage_buckets_and_policies.sql
│       ├── 0004_seed_initial_admin_template.sql
│       ├── 0005_first_admin_bootstrap.sql
│       ├── 0006_grant_authenticated_table_privileges.sql
│       ├── 0007_public_website_support.sql
│       └── 0008_seed_framestudio_public_content.sql
└── src/
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── public/main.ts
    ├── types/database.ts
    ├── lib/
    │   ├── supabase.ts
    │   └── validators.ts
    ├── contexts/
    │   ├── AuthContext.tsx
    │   └── ToastContext.tsx
    └── components/
        ├── auth/
        │   ├── AuthPortal.tsx
        │   └── SupabaseSetupScreen.tsx
        ├── layout/
        │   └── AdminLayout.tsx
        ├── ui/
        │   ├── Button.tsx
        │   ├── Card.tsx
        │   ├── FormFields.tsx
        │   ├── MediaUploaders.tsx
        │   ├── Modal.tsx
        │   ├── StorageImage.tsx
        │   └── VideoPreviewPlayer.tsx
        └── modules/
            ├── DashboardView.tsx
            ├── PortfolioView.tsx
            ├── CategoriesView.tsx
            ├── ServicesView.tsx
            ├── PackagesView.tsx
            ├── EnquiriesView.tsx
            ├── TestimonialsView.tsx
            ├── FaqsView.tsx
            ├── MediaLibraryView.tsx
            ├── ProcessStepsView.tsx
            ├── WebsiteContentView.tsx
            └── SettingsView.tsx
```

---

## Windows CMD Installation Commands

```cmd
git clone <YOUR_REPO_URL> framestudio-admin
cd framestudio-admin
npm install
copy .env.example .env.local
```

Edit `.env.local` and set your Supabase credentials:

```env
VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"
VITE_SITE_URL="http://localhost:3000"
```

Run locally:

```cmd
npm run dev
```

Build and type-check:

```cmd
npm run lint
npm run build
```

---

## Supabase Setup & Migrations

1. Create a new project in [Supabase](https://supabase.com/dashboard).
2. Open **SQL Editor** and run the migrations in exact numerical order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_security.sql`
   - `supabase/migrations/0003_storage_buckets_and_policies.sql`
   - `supabase/migrations/0005_first_admin_bootstrap.sql` (or run `0004_seed_initial_admin_template.sql` manually)
   - `supabase/migrations/0006_grant_authenticated_table_privileges.sql`
   - `supabase/migrations/0007_public_website_support.sql`
   - `supabase/migrations/0008_seed_framestudio_public_content.sql`
3. **Disable Public Signups**:
   - In Supabase Dashboard → **Authentication → Providers → Email**, disable public signups or restrict invitations.
4. **Provision First Super Admin**:
   - In **Authentication → Users → Add user**, create your initial administrator user.
   - Copy the created User `UID`, open `supabase/migrations/0004_seed_initial_admin_template.sql`, fill in `v_user_id` and `v_email`, and execute it in the SQL Editor.
5. **Configure Password Recovery Redirect URL**:
   - In **Authentication → URL Configuration**, add:
     - `http://localhost:3000/reset-password`
     - `https://YOUR_VERCEL_DOMAIN.vercel.app/reset-password`
6. **Deploy Edge Functions (Optional Webhooks & Team Invites)**:
   ```cmd
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase secrets set ENQUIRY_WEBHOOK_SECRET="REPLACE_WITH_LONG_RANDOM_SECRET"
   npx supabase functions deploy admin-enquiry-intake
   npx supabase functions deploy admin-provision
   ```

---

## Vercel Deployment Instructions

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In **Vercel → Add New Project**, import the repository.
3. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
4. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SITE_URL` (`https://your-admin-domain.vercel.app`)
5. Deploy. `vercel.json` automatically configures SPA rewrites and strict HTTP security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Robots-Tag: noindex, nofollow`).

---

## Security Checklist

- [x] **No Public Admin Registration**: First admin provisioned via trusted server/SQL process; subordinate admins invited only by `super_admin`.
- [x] **Dual-Layer Access Control**: Frontend requires active Supabase session + `public.admins` membership; PostgreSQL enforces `is_active_admin()` & `is_super_admin()` on every table and bucket.
- [x] **Privilege Escalation Guard**: Trigger prevents removing/demoting the last active `super_admin`; regular admins cannot mutate `admins.role`.
- [x] **Public vs Private Storage**: `portfolio-videos`, `portfolio-thumbnails`, and `website-media` allow public read for published showcase playback, while `admin-avatars` stays strictly private and all writes require active admin RLS.
- [x] **Rate-Limited Enquiry Intake**: Public website enquiries submit through `public.submit_public_enquiry(...)` (`SECURITY DEFINER`) with duplicate & burst throttling, keeping `enquiries` rows strictly invisible to `anon`.
- [x] **No Service Role Key in Client**: `SUPABASE_SERVICE_ROLE_KEY` is never prefixed with `VITE_` and never bundled into frontend code.
- [x] **File & URL Validation**: MP4/MOV uploads verify MIME, extension, size, and ISO Base Media container header; YouTube/Instagram links enforce strict `https://` parsing without downloading third-party Instagram media.
- [x] **CSV Formula-Injection Protection**: Enquiry CSV exports neutralize leading `=`, `+`, `-`, `@` spreadsheet formulas.
- [x] **Production Build Hardening**: Source maps disabled (`sourcemap: false`), JS minified, and strict CSP/HSTS headers configured in `vercel.json`.
