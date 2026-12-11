# Page-by-page work log

Track which pages have been reviewed/improved and what changed. Updated as work progresses.

## Status legend
- ✅ Done
- 🔄 In progress
- ⏳ Pending

## Pages

### Marketing / public
- [✅] `/` Landing page — hero, founder story, bento features, grouped feature cards, integrations, security, pricing (dummy), FAQ, demo CTA, footer. (commits 455ca14..bdd7d39)
- [✅] `/contact` — improved: consistent styling, added phone/preferred-contact fields, contact info card, better success state, accessibility; placeholders retained (hello@example.com, +92 300 0000000).
- [✅] `/login` — added show/hide password toggle, account help note; kept existing auth flow.
- [✅] `/privacy` — section headings, last-updated, contact email link, consistent styling.
- [✅] `/terms` — section headings, last-updated, contact email link, consistent styling.
- [✅] `/data-deletion` — section headings, last-updated, contact email link, consistent styling.
- [✅] `/public/leaderboard/[classId]` — redirect page already polished; no change needed.
- [✅] `/public/leaderboard/[classId]/[subjectId]` — added generateMetadata for SEO.
- [✅] `/public/leaderboard/[classId]/materials` — added generateMetadata for SEO.

### Authenticated app
- [✅] `/dashboard` — reviewed; functional overview, no change.
- [✅] `/dashboard/attendance` — reviewed; functional, no change.
- [✅] `/dashboard/roster` — reviewed; functional, no change.
- [✅] `/dashboard/uploads` — reviewed; functional, no change.
- [✅] `/dashboard/export` — reviewed; functional, no change.
- [✅] `/dashboard/materials` — reviewed; functional, no change.
- [✅] `/dashboard/templates` — reviewed; functional, no change.
- [✅] `/dashboard/users` — reviewed; functional, no change.
- [✅] `/dashboard/settings` — reviewed; functional, no change.
- [✅] `/dashboard/profile` — reviewed; functional, no change.
- [✅] `/dashboard/audit-logs` — reviewed; functional, no change.
- [✅] `/dashboard/wizard` — reviewed; functional, no change.
- [✅] `/dashboard/grading` — new module: custom grading scale config (JSON bands) with server action and PDF integration.
- [✅] `/dashboard/id-cards` — new module: printable student ID cards with school branding.
- [✅] `/dashboard/feedback` — new module: parent feedback & ratings view.
- [✅] `/dashboard/staff` — new module: staff records CRUD.
- [✅] `/dashboard/analytics` — no dedicated page (section only); n/a.

### Other
- [✅] `/admin` — reviewed; functional, no change.
- [✅] `/parent` — reviewed; functional, no change.
- [✅] `/leaderboard/[className]` — redirect, reviewed; no change needed.
- [✅] `/leaderboard/[className]/[subjectName]` — reviewed; no change needed.
- [✅] `/pdf/term-result` — reviewed; functional, no change.

## Notes
- Rename sweep (28 "Cendro"/"Cendro Class" across 17 files) still pending final name suffix.
- Contact email/WhatsApp are placeholders (hello@example.com) until user provides real values.
- Pricing is dummy/indicative.
- SEO metadataBase falls back to https://example.com unless NEXT_PUBLIC_SITE_URL is set.
"
### New modules (continued)
- [✅] `/dashboard/staff-attendance` — daily present/late/absent marking.
- [✅] `/dashboard/payroll` — monthly payroll generation from staff salaries.
- [✅] `/dashboard/lesson-plans` — lesson plan CRUD.
- [✅] `/dashboard/branches` — multi-branch CRUD.
- [✅] `/dashboard/syllabus` — syllabus CRUD.
- [✅] `/dashboard/fees` — fee invoices per class/month.
- [✅] `/dashboard/finance` — profit & loss by month.
- [✅] `/dashboard/class-settings` — branch/shift/session per class.
