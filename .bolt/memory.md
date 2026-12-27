# Project memory

## Product intent & audience

- Project: "acadmy.flow" — an academy/institute management app (imported from GitHub: `ahadkhan200666-bot/acadmy.flow`).
- Features: dashboard, students, classes, attendance, fees, analytics, reports, settings, login, data layer, and a Cloudflare Worker backend with D1-style database migrations.
- Audience: academy administrators/staff managing students, classes, attendance, and fee records.
- Active direction: converting the single-academy app into multi-tenancy (multi-academy). Phase 1 = schema + auth groundwork only, explicitly no academy CRUD/signup/branch-management UI.

## Brand personality & voice

- Not yet inferred; no explicit brand guidance from the user.

## Visual design & UX direction

- Not yet inferred from user input; UI conventions exist only in imported code. Phase 1 requires zero UI changes — prototype stays visually intact.

## Decisions, constraints & rationale

- App originally built for Cloudflare; repo imported via archive download (git blocked here). Dependencies installed; type check and production build pass.
- Backend is not connected to persistent storage in this environment; connecting to built-in DB was offered as a follow-up. User has not requested Supabase or any Cloudflare infrastructure changes.
- Backend baseline (audited): 11 tables across migrations `0001`–`0005` (`token_version` on staff from 0004; `monthly_fees`, `archived` from 0005). Tokens (`worker/src/auth.ts`) carry `{ userId, tv, exp }` HMAC-signed; `authenticate()` re-reads staff from DB per request. Worker queries are single-tenant with no tenancy filter.
- Phase 1 scope reported and awaiting user confirmation before any modification. Confirmed plan:
  - New migration `0006_academies.sql`: `academies` table (id TEXT PK, name NOT NULL UNIQUE COLLATE NOCASE, status CHECK active/inactive, created_at); seed one deterministic default academy with `ON CONFLICT(id) DO NOTHING` for re-run safety.
  - Nullable `academy_id` + per-table indexes on the stamped tables (classes, class_sections, staff, students, attendance_sessions, attendance_records, verifications, call_jobs, call_notes, monthly_fees, audit_events). `login_throttle` gets no column — it inherits isolation via its staff row.
  - Backfill via one column-scoped `UPDATE ... WHERE academy_id IS NULL` per table (cannot fire attendance-lock, reconciliation, or call-job triggers).
  - `settings` untouched (single-row `id='app'`); per-academy settings deferred.
  - **Classes uniqueness stays global `UNIQUE(name)` unchanged** (user instruction overrides earlier plan to rebuild with `UNIQUE(academy_id, name)`); per-academy name checks move to code level later.
  - Auth: `AuthUser` gains `academyId`; `issueToken()` adds signed `aid` claim, but `authenticate()` trusts DB `staff.academy_id` (aid only a mismatch check). Legacy tokens without `aid` remain valid — no forced logouts.
  - Audit tenant isolation: `db.audit()` stamps `academy_id` from the actor on every new audit row.
  - Login response includes `academyId`; `bootstrap-admin.ts` staff INSERT gains default `academy_id`.
  - Verification only: worker typecheck + production build. Migrations are never run against production; file created but unapplied.
- Out of scope for Phase 1: query scoping in `db.ts` (Phase 2 bulk work), academy CRUD/signup, UI/frontend type changes, Cloudflare/Supabase changes.

## Open questions & assumptions

- Does the user want the Cloudflare-specific backend connected to the built-in database for persistent storage?
- Onboarding of additional academies (signup flow vs admin-created) — deferred past Phase 1.
- Per-academy settings model still to be designed.
- Per-academy class name uniqueness enforcement location (code-level checks now that DB constraint stays global) — to be addressed in Phase 2.