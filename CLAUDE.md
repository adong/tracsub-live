# Tracsub Live
Portfolio demo of Tracsub, a subscription manager. Spec: SPEC.md.
Mockups: design/mockups (*.dc.html, open in a browser). Design tokens:
design/tokens.json and design/tokens.css. Design rules: design/design-system.md.

## Commands
- Install: npm install
- Run locally: npm run dev
- Build (must pass before anything counts as done): npm run build
- Claude artifact: npm run build:artifact, then republish every file in
  dist-artifact to the "Tracsub Live" artifact (slug 1e67ef7a-a626-49d8-8024-7e737c1d3b32).
  That build keeps routes in memory, because an artifact can't use page addresses.

## Where things live
- src/styles.css: the design tokens as CSS variables, mapped to Tailwind
  colors (bg-surface, text-ink, bg-primary ...). The only place colors live.
- src/data/sample.ts: the fake sample data, with dates relative to today.
- src/store.tsx: app state and every action (cancel, change plan, autopay,
  remove, add, import, reset). Saved to localStorage.
- src/components: the shared component set. src/pages: one file per screen.

## Decisions
- No backend. All data is fake sample data, saved to localStorage.
- Fictional service names only; no real brand logos.
- Design tokens live in one file. Never hard-code colors, spacing or
  font sizes in components.
- Every screen supports light and dark mode and works at 390 px wide and on desktop.
- WCAG 2.2 AA: every control has a label; everything works by keyboard.
- Every change (cancel, plan change, autopay, remove) has a confirm step and a
  success state.

## How I work
- I'm a product designer, not an engineer. Explain trade-offs in plain
  language before big decisions.
- One screen at a time. When a screen is done, show me a screenshot
  next to its mockup.
