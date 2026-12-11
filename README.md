# School / College / Academy ERP — Usage Guide (Roman Urdu)

Yeh document app ke har feature ko Roman Urdu mein explain karta hai, ke kya karta hai aur kaise use karna hai. App ek multi-school ERP hai jisme ek Super Admin (aap) aur har school ka apna admin/teachers hote hain.

---

## 1. Login & Roles

- **Super Admin (admin)**: `/admin` par login. Sab schools manage karta hai, features on/off, lock/unlock.
- **School Admin (school)**: apni school ka dashboard.
- **Teacher (teacher)**: sirf assigned classes ka dashboard.
- Login page: `/login`. Username + password.

---

## 2. Dashboard (Overview)

- Path: `/dashboard`
- KPI cards: total students, classes, staff, pending fees, etc.
- Quick links to common actions.
- Outstanding fees banner agar pending invoices hain.

---

## 3. Student Roster (`/dashboard/roster`)

- Students add/edit/delete, roll number, section, study group (A/B/C), father name/phone, parent email.
- Class wise filter.
- QR badge generate/print for attendance.

**Use kaise karein:**
1. Class select karein.
2. "Add Student" click karke details bharein.
3. Roll number unique hona chahiye class ke andar.

---

## 4. Attendance — QR Check-in (`/dashboard/attendance`)

- Daily attendance via QR scan ya manual roll call.
- Present/Late/Absent status.
- Method: QR ya MANUAL.

**Use:**
1. Class select karein, date choose karein.
2. QR scan karein ya manually mark karein.
3. Save.

---

## 5. Manage Data (`/dashboard/uploads`)

Tabs:
- **Upload Data**: Excel/CSV se scores upload.
- **Manual Entry**: Bina spreadsheet ke har student ke marks enter karein (subject, test name, date, total marks).
- **Check Copies / Upload Copies**: Copy checking workflows.
- **Notebook Logs**: Notebook check status.
- **Upload Contacts**: Parents phone/email upload.
- **WhatsApp Queue**: pending messages view/send.
- **Send Parent Notice**: custom parent alerts.
- **Message Templates**: WhatsApp message templates customize.
- **Manage Scores**: edit existing scores.
- **Manage Tests**: tests list/manage.

---

## 6. Result Wizard (`/dashboard/wizard`)

- Step-by-step result generation: class, subject, test select karke result cards/leaderboard generate.
- WhatsApp pe results bhejne ka option.

---

## 7. Data Export (`/dashboard/export`)

- Various data (students, scores, etc.) CSV/Excel export.

---

## 8. ID Cards (`/dashboard/id-cards`)

- Student ID cards design controls (colors, layout).
- Per-card PNG download.
- Print all.

---

## 9. Grading Scale (`/dashboard/grading`)

- Custom grade bands (A+, A, B, ...).
- Live preview of bands as you edit.

---

## 10. Feedback (`/dashboard/feedback`)

- Parents feedback & ratings view.

---

## 11. Term Marks Entry (`/dashboard/term-marks`) — NEW

- Ek hi grid mein 1st Term, 2nd Term, Final Term marks enter karein sab students ke liye.
- Class + Subject select karein, total marks set karein, sab students ke marks bharein, Save.

**Use:**
1. Class select.
2. Subject name type karein.
3. Total marks set karein.
4. Har student ke liye 3 terms ka marks bharein (blank chhod sakte hain).
5. "Save Term Marks" click.

---

## 12. Staff Management (`/dashboard/staff`)

- Staff add/edit/delete, designation, phone, email, salary.
- CSV export.

---

## 13. Staff Attendance (`/dashboard/staff-attendance`)

- Staff daily attendance.
- CSV export.

---

## 14. Payroll (`/dashboard/payroll`)

- Monthly payroll records per staff.
- Payslip PDF download (single + bulk "All Payslips PDF").
- Status: DRAFT/PAID.

---

## 15. Users (`/dashboard/users`)

- Teachers/staff users manage, assign classes & subjects.

---

## 16. Admissions (`/dashboard/admissions`)

- Applicants track (Applied/Admitted/Rejected).
- CSV export.

---

## 17. Lesson Plans (`/dashboard/lesson-plans`)

- Lesson plans by class/subject with date.
- CSV export.

---

## 18. Syllabus (`/dashboard/syllabus`)

- Syllabus & chapters by class/subject.
- CSV export.

---

## 19. Homework (`/dashboard/homework`)

- Homework assign by class/subject with due date.
- CSV export.

---

## 20. Class Materials (`/dashboard/materials`)

- Upload/share worksheets, notes, PDFs by class/subject.

---

## 21. Fees (`/dashboard/fees`)

- Generate fee invoices per class/month.
- Per-invoice PDF + bulk "All Invoices PDF".
- Status: PAID/UNPAID.

---

## 22. Finance / P&L (`/dashboard/finance`)

- Income vs expense, profit/loss summary.
- CSV export.

---

## 23. Branches (`/dashboard/branches`)

- Multi-branch management (name, address).
- CSV export.

---

## 24. Class Settings (`/dashboard/class-settings`)

- Assign branch/shift/session to each class.
- CSV export.

---

## 25. Templates (`/dashboard/templates`)

- Message templates (WhatsApp) customize.

---

## 26. Analytics (`/dashboard/analytics`)

- Class trend charts, performance analytics.

---

## 27. Super Admin (`/admin`)

Tabs:
- **Manage Schools**: create/edit/delete schools, reset passwords, impersonate (open dashboard), lock/unlock account, feature access toggle.
- **PKR Payments**: approve/reject subscription payments.

**Feature Access (per school):**
- Shield icon click karein → checkboxes se features on/off karein. Disabled features sidebar se hide ho jate hain aur route block ho jata hai.

**Lock Account:**
- Lock icon click → account suspend (school login block effectively via status).

---

## 28. Public Leaderboard

- `/public/leaderboard/[classId]` — public result view.
- `/public/leaderboard/[classId]/materials` — public materials.

---

## 29. PDF Term Result

- `/pdf/term-result` — printable term result card.

---

## 30. Legal Pages

- `/privacy`, `/terms`, `/data-deletion`, `/contact`.

---

## Setup (Developer)

1. `.env` file banao `.env.example` se values fill karo.
2. `npm install`
3. `npx prisma generate`
4. DB schema: raw SQL via `npx prisma db execute --file <sql> --schema=./prisma/schema.prisma` phir `npx prisma generate`.
5. `npm run dev` (dev) ya `npm run build && npm start` (prod).

---

## Notes

- DB: remote Postgres (Prisma). Local Postgres abandoned due to issues.
- Migrations: `prisma migrate dev` broken (UTF-16); raw SQL use karo.
- Button component `asChild` support nahi karta; Link/anchor with classes use karo.
- Server actions returning objects direct form `action` mein use nahi ho sakte; client forms with `useTransition`.

---

Roman Urdu guide complete. Har feature ka detail upar hai. Koi sawal ho to contact karein.