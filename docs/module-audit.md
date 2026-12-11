# Module audit — claimed vs. built

Cross-check of the 33 modules listed on the Student Care reference site against this codebase (schema, dashboard routes, components). Status key: **Built** = working feature in repo, **Partial** = something exists but not the full module, **Missing** = not implemented.

| # | Module | Status | Evidence / notes |
|---|---|---|---|
| 1 | Admission Management | Built | /dashboard/admissions applicant tracking with enrollment status. |
| 2 | Biometric Attendance Management | Partial | Attendance module exists (QR + manual); no biometric hardware integration |
| 3 | Student Digital ID Card Generation | Built | /dashboard/id-cards page renders printable cards with school branding (logo, name, roll no, class/section, father name, photo placeholder). |
| 4 | Examination Management | Built | Scores, tests, subjects, grading |
| 5 | Datasheet & Slips | Built | Term result wizard, PDF export |
| 6 | Roll No. Slips | Built | Covered by export/wizard flows |
| 7 | Student Certificates Generation | Built | monthly-certificate component, federal result card |
| 8 | Custom Grading Policy Configuration | Built | /dashboard/grading page stores grade bands as JSON on School.gradingScale; PDF result cards use the configured scale. |
| 9 | Homework Management | Built | /dashboard/homework CRUD by class/subject with due dates. |
| 10 | Assignments Management | Built | Covered by /dashboard/homework. |
| 11 | Video Lectures Management | Missing (external) | Developer-provided guided tutorial videos for users — support/onboarding content, not a teacher feature. Not in-app. |
| 12 | Lesson Plans | Built | /dashboard/lesson-plans CRUD (title, content, class, subject, date). |
| 13 | Syllabus Management | Built | /dashboard/syllabus CRUD by class & subject. |
| 14 | Worksheets | Built | ClassMaterial uploads (type worksheet via materials). |
| 15 | Practice Materials | Built | ClassMaterial uploads (practice materials). |
| 16 | Fee & Vouchers Management | Built | /dashboard/fees generate invoices per class/month, track paid/unpaid. |
| 17 | 1BILL Fee Collection (consumer no.) | Partial | Manual tracking built; gateway integration pending. |
| 18 | 1GO Fee Collection (RAAST QR) | Partial | Manual tracking built; gateway integration pending. |
| 19 | Accounts & Finance Statements | Built | /dashboard/finance monthly P&L from fees + payroll. |
| 20 | Profit & Loss Statements | Built | /dashboard/finance revenue/expenses/profit by month. |
| 21 | Payroll System | Built | /dashboard/payroll generates monthly draft payroll from Staff salaries. |
| 22 | WhatsApp SMS System | Built | WhatsAppQueue + WhatsAppAuth + templates |
| 23 | Parents Portal | Built | /parent page + parent auth |
| 24 | Parents Feedback | Built | /parent feedback form + /dashboard/feedback view; Feedback model. |
| 25 | Ratings & Reviews | Built | 1-5 star ratings via /parent feedback form; aggregated in /dashboard/feedback. |
| 26 | Staff Management (Records & Profiles) | Built | /dashboard/staff CRUD over Staff model (name, designation, phone, email, salary). |
| 27 | Staff Attendance / Time Tracking | Built | /dashboard/staff-attendance marks present/late/absent per day. |
| 28 | Software Users (Role & Rights) | Built | /dashboard/users create/manage teacher & student accounts with class/subject access. |
| 29 | Multi Branch Management | Built | /dashboard/branches CRUD + /dashboard/class-settings assignment. |
| 30 | Multi Shift Management | Built | /dashboard/class-settings shift selector per class. |
| 31 | Multi Session Management | Built | /dashboard/class-settings session field per class. |
| 32 | Customer Support / Help | Missing (external) | Not in-app |
| 33 | Video Trainings / Tutorials | Missing (external) | Developer-provided guided videos — same as #11 (support content, not a teacher feature) |

## Rule
Do not claim a module on the marketing site or in sales until its status is **Built**. Partial modules must be described as "coming soon" or scoped to what actually works. This protects against the competitor's "complete solution" framing being tested against reality.

## Priority gaps to close for parity
1. Fees + RAAST/1BILL integration (biggest revenue driver in this market).
2. Multi-branch / multi-shift / multi-session (needed for school groups).
3. Staff management + staff attendance + payroll.
4. Custom grading policy config.
5. Student digital ID card generation.
6. Parents feedback + ratings/reviews.
