# Visual Audit & Suggested Fixes

## Overall Vibe
Modern, premium "school SaaS" feel. Dark, glowing marketing pages (home, login) paired with a clean, light, data-heavy dashboard. Reads professional and trustworthy, but the dark→light transition between marketing and app makes it feel like two slightly different products.

## Suggested Visual Fixes (Small, Targeted)
1. ✅ Unified theme: marketing gradients now use theme-aware primary tokens (primary/10, primary/20) and global body gradient uses primary/5 instead of hardcoded indigo-900.
2. ✅ Fixed washed-out "Welcome Back." heading on login (now solid foreground color).
3. ✅ Lightened secondary/muted grey text in dark mode (muted-foreground 0.6 → 0.72).
4. ✅ Added bottom padding on mobile (pb-20 → pb-24) so fixed bottom nav doesn't overlap content.
5. ✅ Roster table now has min-width + horizontal scroll on mobile.
6. ✅ Admin icon buttons now have aria-labels and larger tap targets (h-9 w-9).
7. ✅ Materials list now contained in a scrollable region (max-h) instead of endless page scroll.
8. ✅ Guided tour modal closes on backdrop click; X button already skips and localStorage prevents re-show.
9. ✅ Added global :focus-visible outline using theme ring color.
10. ✅ Softened stacked shadow layers behind the live-rankings card (shadow-2xl → shadow-md).

## Breakpoint Notes
- Desktop (1440px): strongest layout; sidebar + content with good spacing. Roster table dense; materials grid long.
- Tablet (768px): forms reflow to single column well; roster starts to feel cramped.
- Mobile (390px): bottom nav works but overlaps content; roster table shows few columns; materials list is very long.

## Landing Page Fix
- Removed the non-existent "Digital Pen Tool" feature card; replaced with "Daily Attendance & Alerts" (button-based marking + WhatsApp alerts for absentees).
- Reworded "Manual Grading & Feedback" to drop the digital-pen claim.

## Pages Reviewed
Home, Login, Parent Portal, Terms, Privacy, Data Deletion, Admin, all /dashboard/* routes, public leaderboards, /leaderboard/*, PDF term result — at mobile, tablet, and desktop widths.
