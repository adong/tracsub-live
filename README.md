# Tracsub Live

A working web demo of Tracsub, a subscription manager: find every subscription,
get warned before money leaves, and cancel, change or keep each plan in a few taps.
Built from the Tracsub v1 mockups and design system. See SPEC.md for scope.

## Run it

```bash
npm install
npm run dev
```

Open the address it prints. Choose "Continue as demo user" to jump straight in,
or "Get started" to walk through sign-up, connecting a (fictional) bank and importing.

## Try these flows

| Scenario | Where to start |
| --- | --- |
| Cancel a trial before it charges | Dashboard banner "Tunebox trial ends in 2 days" |
| Turn off autopay | Any subscription, Autopay switch |
| Downgrade an expensive plan | Subscriptions, sort by price, Change plan |
| Remove one cancelled elsewhere (with undo) | Any subscription, Remove from Tracsub |
| Ask the company about a charge | Any subscription, Get help |
| Act on a price increase | Dashboard "FitLoop is raising its price" |
| Drop what I barely use | Dashboard "Monthly check-in", answer "A little" for Streamly |
| Find a better deal | Deals and offers |
| First run | Settings, Sign out, then Get started |

Settings has Reset demo, a light/dark/system theme switch, "Simulate a load error"
to show error states, and a link to the component library (/components).

## Notes

- All data is fake and stays in this browser (localStorage). Dates are relative to
  today, so the story is the same whenever someone opens it.
- `npm run build` must pass before anything counts as done.
- Deploy: push to GitHub and import the repo in Vercel. vercel.json already
  sends every path to the app.
