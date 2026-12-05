# SakhiSetu Member PWA — Visual Acceptance Tracker (33 Screens)

Target Primary Viewport: **390 × 844**
Also Verified At: **360 × 800**, **375 × 812**, **412 × 915**, **430 × 932**, **768 × 1024**, **1440 × 900**
Visual Source of Truth: Boards 1, 2, 3 (`frontend/design-reference/boards/`) & individual crops (`frontend/design-reference/screens/`)

| # | Screen | Reference Image | Route / Mode | Primary Component(s) | Status | Verified Artifact / Notes |
|---:|---|---|---|---|---|---|
| 01 | Splash | `screens/01-splash.png` | `/?stage=splash` | `app/page.tsx`, `SakhiIllustrations.tsx` | PASS | `g2-01-splash-390.png` (bicolor wordmark + flush women community SVG) |
| 02 | Welcome | `screens/02-welcome.png` | `/` (`stage=welcome`) | `app/page.tsx`, `SakhiIllustrations.tsx` | PASS | `g1-02-welcome-390.png` (women under tree + Get Started + TE toggle) |
| 03 | Onboarding | `screens/03-onboarding.png` | `/?stage=onboarding` | `app/page.tsx`, `SakhiIllustrations.tsx` | PASS | `g1-03-onboarding-s1-390.png`, `g1-03-onboarding-s2-390.png` (3 slides + permissions) |
| 04 | Language Selection | `screens/04-language-selection.png` | `/?stage=language` | `app/page.tsx` | PASS | `g1-04-language-390.png` (EN / తెలుగు radio cards, single-language chrome) |
| 05 | Login | `screens/05-login.png` | `/login` | `app/login/page.tsx`, `SakhiIllustrations.tsx` | PASS | `g2-05-login-390.png`, `g1-05-login-360.png` (bicolor logo, form, rural horizon) |
| 06 | Home | `screens/06-home.png` | `/member` | `HomeSection.tsx`, `MemberAppShell.tsx` | PASS | `g2-06-home-en-390.png`, `g3-06-home-fixed-360.png`, `g2-06-home-te-390.png` |
| 07 | Savings Overview | `screens/07-savings-overview.png` | `/member/savings` (`Overview`) | `SavingsSection.tsx` | PASS | `g3-07-savings-overview-390.png` (coins sprout hero, split cards, progress, chart) |
| 08 | Savings Transactions | `screens/08-savings-transactions.png` | `/member/savings` (`Transactions`) | `SavingsSection.tsx` | PASS | `g3-08-savings-transactions-390.png` (Deposits/Reversals badges + filter pills) |
| 09 | Transaction Details | `screens/09-transaction-details.png` | `/member/savings` (Details Modal) | `SavingsSection.tsx` | PASS | `g3-09-tx-details-390.png` (verification emblem, member/SHG rows, CTA) |
| 10 | Receipt | `screens/10-receipt.png` | `/member/savings` (Receipt View) | `SavingsSection.tsx` | PASS | `g3-10-receipt-390.png` (printable/downloadable dashed voucher) |
| 11 | Loans Overview | `screens/11-loans-overview.png` | `/member/loans` | `LoansSection.tsx` | PASS | `g5-12-loans-active-first-390.png` (active/overdue sorted first) |
| 12 | Active Loan | `screens/12-active-loan.png` | `/member/loans` (Active member) | `LoansSection.tsx` | PASS | `g5-12-loans-active-first-390.png` (principal/interest Next EMI breakdown) |
| 13 | Empty Loans | `screens/13-empty-loans.png` | `/member/loans` (Zero loans) | `LoansSection.tsx` | PASS | `g4-13-loans-empty-390.png` (clipboard coins illustration + actions) |
| 14 | Repayment Schedule | `screens/14-repayment-schedule.png` | `/member/loans` (`LoanScheduleModal`) | `LoanScheduleModal.tsx` | PASS | `g4-14-schedule-390.png` (sanctioned/outstanding header, Next pill, split) |
| 15 | Loan Details | `screens/15-loan-details.png` | `/member/loans` (Detail Modal) | `LoansSection.tsx` | PASS | `g4-15-loan-details-390.png` (principal repaid, accrued interest, rate/tenure) |
| 16 | My SHG | `screens/16-my-shg.png` | `/member/shg` | `ShgSection.tsx` | PASS | `g2-16-shg-390.png` (`ShgBannerIllustration`, 3 stat tiles, list rows) |
| 17 | Member Directory | `screens/17-member-directory.png` | `/member/shg` (`Group Members` tab) | `ShgSection.tsx` | PASS | `g2-17-directory-390.png` (role filters, search, verified status rows) |
| 18 | Services | `screens/18-services.png` | `/member/services` | `ServicesSection.tsx` | PASS | `g5-18-services-390.png` (8 pastel tiles, light header, Services tab active) |
| 19 | Payments | `screens/19-payments.png` | `/member/payments` | `PaymentsSection.tsx` | PASS | `g5-19-payments-390.png` (3 summary categories, filter pills, status cards) |
| 20 | Meetings | `screens/20-meetings.png` | `/member/meetings` | `MeetingsSection.tsx` | PASS | `g6-20-meetings-390.png` (`MeetingCircleIllustration`, Upcoming/Past, `.ics`) |
| 21 | Meeting Details | `screens/21-meeting-details.png` | `/member/meetings` (Detail Modal) | `MeetingsSection.tsx` | PASS | `g6-21-meeting-details-390.png` (agenda, minutes, resolutions, attendance) |
| 22 | Schemes | `screens/22-schemes.png` | `/member/schemes` | `SchemesSection.tsx` | PASS | `g7-22-schemes-fixed-390.png` (medallions, indicative disclaimer, high-contrast pills) |
| 23 | Scheme Details | `screens/23-scheme-details.png` | `/member/schemes` (Detail Modal) | `SchemesSection.tsx` | PASS | `g6-23-scheme-details-390.png` (benefit summary, eligibility rules, DPDP note) |
| 24 | Business | `screens/24-business.png` | `/member/business` | `BusinessSection.tsx` | PASS | `g7-24-business-fixed-390.png` (untruncated titles, 3-col P&L, SKU catalog) |
| 25 | Training | `screens/25-training.png` | `/member/training` | `TrainingSection.tsx` | PASS | `g7-25-training-fixed-390.png` (formatted categories, Details & Enrolled pills) |
| 26 | Course Details | `screens/26-course-details.png` | `/member/training` (Course Modal) | `TrainingSection.tsx` | PASS | `g6-26-course-details-390.png` (duration, overview, certificate assurance) |
| 27 | Grievances | `screens/27-grievances.png` | `/member/grievances` | `GrievancesSection.tsx`, `GrievanceModal.tsx` | PASS | `g8-27-grievances-fixed-390.png` (counselor hero, full-width New Grievance CTA) |
| 28 | Grievance Tracking | `screens/28-grievance-tracking.png` | `/member/grievances` (Ticket Modal) | `GrievancesSection.tsx` | PASS | `g7-28-grievance-detail-390.png` (ticket #GRV, priority/status pills, description) |
| 29 | Notifications | `screens/29-notifications.png` | `/member/notifications` | `NotificationsSection.tsx` | PASS | `g7-29-notifications-390.png` (category icon tiles, unread indicator, filters) |
| 30 | Profile | `screens/30-profile.png` | `/member/profile` | `ProfileSection.tsx` | PASS | `g8-30-profile-390.png` (centered avatar, masked PII, clean App language toggle) |
| 31 | Settings | `screens/31-settings.png` | `/member/settings` | `MemberSupportViews.tsx` | PASS | `g8-31-settings-390.png` (language, connection status, PWA install, About card) |
| 32 | Privacy & Consent | `screens/32-privacy-and-consent.png` | `/member/privacy` | `MemberSupportViews.tsx` | PASS | `g8-32-privacy-390.png` (DPDP safeguards banner & consent logs) |
| 33 | Help & Support | `screens/33-help-and-support.png` | `/member/help` | `MemberSupportViews.tsx` | PASS | `g8-33-help-390.png` (`HelpSupportIllustration`, FAQ cards, grievance link) |
