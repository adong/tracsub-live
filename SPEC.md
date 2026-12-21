# Tracsub Live — Spec (draft v0.2)

## Goal
A working, clickable web version of Tracsub, my subscription-manager case study,
so interviewers can use the real flows instead of static mockups.

## Problem (from the case study research, US)
- People average about 17 subscriptions and spend about $640 a year on them.
- 75% have forgotten to pay an account; 40% have forgotten about a free trial.
- Interview pain points: too many accounts; trials renew by default; payments,
  expirations and spend are hard to track; cancelling and refunds are hard;
  deals are hard to find; there is no single overview.

## Audience
- Maya, the trial collector: 29, 12 subscriptions, 2-3 trials at a time,
  mostly on her phone. Wants to cancel in under a minute.
- David, the household budget keeper: 41, 19 subscriptions for a family of
  four, plans on desktop. Wants one view and to cut what nobody uses.
- Demo audience: design interviewers clicking through on desktop or phone.

## v1 scope (must have)
1. Sign in and onboarding: welcome, sign in, create account, turn on
   reminders. Any input works; "Continue as demo user" skips it.
2. Connect and import (simulated): pick a bank or email account, sign in on
   the provider's page (fictional "Harbor Bank"), consent screen, scanning,
   then review and import what was found.
3. Dashboard: monthly and yearly spend, this month paid vs still to come,
   due this week, free trials, a trial-ending banner, due soon.
4. Add and remove a subscription by hand. Fields: service name, category
   (entertainment, home, shopping, professional), plan, price, billing cycle,
   next payment date, card (last 4 digits only), free trial and end date.
5. Subscriptions: list with search, filters (all, trials, due this week,
   expiring) and sort.
6. Subscription details: plan, price, next payment, card, payment history,
   autopay switch. Actions: change plan, cancel, remove from Tracsub, get help
   from the company (help center, phone, chat).
7. Confirmation for every change: a confirm step before, a success state
   after. This stands in for the verification email.
8. Reminders: list (trials ending, due this week, expiring) and a month
   calendar view, with a badge count on the bell.
9. Price-increase alerts: old and new price, change per month and year,
   price history, and keep / compare plans / cancel before the new price.
10. Monthly check-in: "Still using it?" with three answers; after three
    months of light use, suggest a cheaper plan.
11. Activity: spend over six months, spend by category, recent changes.
12. Deals and offers: sample deals for plans the user already has, compared
    with the current plan, with referral fees labelled.
13. Tracsub's own plan (Tracsub Plus) listed like any other subscription,
    with the same one-tap cancel and a "How Tracsub makes money" note.
14. Web layout with a left sidebar for every screen above, plus Settings.

## Design only (mocked up, not built in the web demo)
- Home Screen widgets and Lock Screen notifications (need a native app).

## v2 (after v1 ships)
- Household sharing: who pays for each plan and each person's share.
- Trial protection: lock the card a trial was started on (card partner).
- Cancel for me: Tracsub cancels on the service's site.
- AI assistant that answers questions from the user's own subscriptions.

## Out of scope
- Real bank, card or email connections; real payments; real emails.
- Bill negotiation, credit scores, net worth.
- Paper bills such as rent and utilities.

## Data
- Fake sample data only: 15 subscriptions with fictional service names and no
  real logos. Include 2 trials ending soon, 1 plan expiring this month, and
  1 upcoming price increase.
- Saved in the browser (localStorage) so a visitor's changes stick; Reset demo
  restores the sample data.
- Dates are relative to the day the demo is opened, so trials are always
  "ending in 2 days" whenever an interviewer clicks through.
- Fields per subscription: id, name, category, plan, price, billingCycle,
  nextPaymentDate, lastPaymentDate, expirationDate, cardLast4, autopay,
  isTrial, trialEndDate, status, priceHistory, usageCheckins, helpLinks.

## Design
- Tracsub design system: design/tokens.json and design/design-system.md
  (teal #009cac brand, #007f8b buttons, mint #64d8ac, slate #344858 text, Lato).
- Match the screens in design/mockups (exported from Tracsub v1 mockups).
- Light and dark mode.
- Responsive: phone at 390 px with a bottom tab bar; desktop at 1440 px with
  a left sidebar.
- Accessible to WCAG 2.2 AA: keyboard navigation, visible focus, contrast,
  a label on every control.
- Every screen has empty, loading and error states.

## Done means (per screen)
- A screenshot matches its mockup side by side.
- Works at phone and desktop widths, in light and dark.
- Works with the keyboard alone.
- The build passes with no console errors.

## Tech
React + TypeScript + Tailwind CSS, set up with Vite. No backend. Deployed on
Vercel.

## Open questions (defaults used in the build until decided)
- Tracsub's own price: free with optional Tracsub Plus at $3.99 a month (placeholder).
- Email access: which providers, and what the consent screen says about it.
- Check-in rules: the demo checks in on up to 5 plans a month.
- Native app: widgets and Lock Screen alerts stay design-only.
- Sample data: the mockup names (Tunebox, Streamly, FitLoop, ...) are kept.
- Name and address: Tracsub, on the default Vercel address for now.
