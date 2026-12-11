# Reference: Student Care (studentcare.pk) → CendroCampus

Source: https://studentcare.pk (visited 2026-12-11)
Competitor: Student Care by Innovexcell Pvt Ltd, Islamabad (since 2016, 1,150+ institutions, 560k+ students). Strategic partner of 1LINK (1BILL + 1GO / RAAST QR).

This file records what we are ADAPTING (ideas/structure/positioning) from that site into the Cendronyx product line. We are NOT copying verbatim text, brand names, or trademarked assets.

## What we ARE taking

### 1. Positioning & copy angles (rewrite in our own words)
- Benefit-led hero line in the style of "The only software your school needs" + "Stop juggling registers—start growing your institute today."
- Role-based value framing: "Built for every role in your school" with tabs/cards for School Owner, Accountant, Principal, Teacher, Parent.
- Stakeholder-benefit section ("Stakeholders benefits") showing how each role gains.
- "Complete solution for schools, colleges & academies" as the feature-block headline, with the sub-line "All features designed to streamline operations and connect stakeholders." (adapt wording)
- Trust/social proof: institution count, student count, years in business, named schools, customer quotes.
- "How it works" section with 3 role flows: Admin (web portal), Parents (web/app, own child only), Teacher (attendance, homework, results).
- Pricing presentation: tiered by student count, annual subscription, "pay once a year," free trial, Enterprise tier with custom domain + branded app.
- "How to Buy" / onboarding steps: institute name, owner name, owner mobile (registered).

### 2. Feature set & grouping
Mirror the module list (our build already covers most of it). Group into the same categories for marketing:

Note: on that site, "Video Lectures Management" and "Video Trainings / Tutorials & Guides" are developer-provided guided videos for users (support/onboarding), not teacher features. Treat them the same way — support content, not a teaching module.
- Admissions, Biometric Attendance, Student Digital ID Cards
- Examinations, Datasheets & Slips, Roll No. Slips, Certificates, Custom Grading Policy
- Homework, Assignments, Video Lectures, Lesson Plans, Syllabus, Worksheets, Practice Materials
- Fee & Vouchers, 1BILL (consumer number), 1GO (RAAST QR)
- Accounts & Finance, Profit & Loss, Payroll
- WhatsApp SMS, Parents Portal, Parents Feedback, Ratings & Reviews
- Staff Management, Staff Attendance/Time Tracking, Software Users (Role & Rights)
- Multi Branch / Multi Shift / Multi Session
- Customer Support, Video Trainings/Tutorials

### 3. Integrations to keep (already in our scope)
- 1LINK / 1BILL fee collection (consumer number)
- RAAST 1GO QR (JazzCash, Easypaisa, any bank app)
- Real-time collection reports with auto late-fee fines
- Parent mobile app + web portal (parent sees only their child)

### 4. Sales motions to adopt
- Free trial funnel (small limit, e.g. 10 students / 3 days / shared domain / generic app)
- Tiered plans by student count (Lite / Plus / Pro / Premium / Enterprise)
- Enterprise tier: custom domain (yourschoolname.com), branded Play Store app, 24/7 priority support
- WhatsApp-first support (named reps + numbers)
- Branded-app upsell as a premium differentiator

## What we are NOT copying
- The name "Student Care" and any brand asset, logo, or trademark.
- Verbatim marketing copy, customer quotes, or school names (those are their customers).
- Their pricing numbers (Rs. 1,000–2,500/month tiers) — use as reference only, set our own.
- Their 1LINK/Innovexcell partnership claims — we are not a 1LINK partner; only claim integrations we actually hold.
- The "since 2016 / 1,150+ institutions" social proof — replace with our own real numbers.

## Action items for our product
1. Rewrite landing hero + feature grid using the benefit-led framing above (see src/app/page.tsx).
2. Update root metadata in src/app/layout.tsx — current title "CendroClass - Academic Result Management" is too narrow for a full ERP.
3. Decide final product name with "Cendro" prefix (e.g. CendroCampus) and sweep the 17 files still saying "Cendro Class."
4. Add a "How it works" section with Admin / Parent / Teacher flows.
5. Add pricing + free-trial + Enterprise (custom domain / branded app) sections when go-to-market is ready.
6. Confirm which of the 33 modules are actually built vs. listed, and close gaps before claiming them.
