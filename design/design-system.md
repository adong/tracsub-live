Tracsub helps people see every subscription in one calm place, catch trials and renewals before they charge, and cancel, switch or find a better deal. The look follows the original Tracsub branding: teal as the primary color, mint as the secondary, slate grays for text, a small set of bright accents for categories, and Lato for all type. The layout is modern and quiet: white cards on a light gray-blue page, one strong action per view, big clear numbers, and status always spelled out in words.

The logo is the Timeline T (chosen 2026-12-21): a `teal` rounded square (radius 8 on a 32 grid) holding a white T whose bar is a timeline, with a `mint` dot for the next payment. Set the name "Tracsub" in `title` weight 900 in `ink` beside it. The mark lives in `LogoMark` (src/components/Layout.tsx) and public/favicon.svg. Don't redraw the original ring mark from screenshots.

## Principles

1. **Money first, then dates.** Every row and card answers "how much" and "when" before anything else.
2. **One strong action per view.** `primary` teal marks the main action or the current place. If everything is teal, nothing is.
3. **Say it, don't just color it.** Every status has a word ("Trial ends in 2 days"), never color alone.
4. **Nothing changes without a confirm.** Cancel, plan changes, autopay changes and removal always show a confirm step and a success message.
5. **Tracsub never holds passwords for other services.** Connecting a bank, card or service happens on that company's own sign-in page.

## Voice and copy

- Plain, calm, second person: "You'll be charged $15.49 on Dec 12."
- Sentence case everywhere, including buttons: "Add subscriptions", "Cancel plan".
- Buttons start with a verb and name the thing: "Turn off autopay", not "Confirm".
- Numbers do the work: "$142.86 a month", "3 trials ending", "Due in 2 days". Relative dates within 7 days, then "Dec 18".
- No exclamation marks, no emoji, no guilt. Prefer "Not used in 60 days. Keep it?"
- Errors say what happened and what to do: "Enter a price, like 9.99."

## Color

- Page: `bg`. Content: `surface` cards with `shadow-card`. Recessed areas inside cards: `surface-sunken`.
- Text: `ink` for primary text and amounts, `ink-muted` for secondary text. Both pass AA on `bg`, `surface` and `surface-sunken` in light and dark.
- Hover: `hover` (light #f3f6f9, dark #283543) for rows, list items and neutral buttons; `hover-teal` (light #ecf8f9, dark #173a44) for text-style teal buttons. They are a light tint, not `surface-sunken`; all text colors keep AA on them. In dark mode a hover gets lighter, not darker.
- Rows inside a card (lists and data tables) take the hover from edge to edge of the card, with no rounded corners: use `row-bleed` on a list row and `table-bleed` on a table. Text stays lined up with the card's padding.
- Only something you can click gets a hover. In a table, a row that opens a page has `row-link-host` on the row and `row-link` on its main link: the whole row is clickable and gets the hover and the focus ring. A row that goes nowhere gets no hover.
- A card that is a link (`card-link`) keeps its color on hover; its shadow gets deeper (`shadow-card-hover`).
- Teal: `teal` (#009CAC, the original primary) is for brand moments only: the logo mark, a chart's current bar, decorative accents. Buttons, the selected nav item and switches use `primary`, a deeper teal that keeps white `on-primary` text readable. Links, active tab labels and teal icons use `primary-text`. Badges and selected chips use `teal-soft` with `on-teal-soft`.
- Mint: `mint` (#64D8AC, the original secondary) fills summary hero cards and chart bars, always with `on-mint` text.
- Status: `warning` for due soon, trial ending and expiring; `critical` for cancel, remove, failed payment and errors; `info` for free trials. Each has a `-soft` fill for badges and banners, and each is always paired with a word.
- Categories use the original accents, as dots, bars and chart segments, never as text: Entertainment `accent-orange`, Home `mint`, Professional `accent-blue`, Shopping `accent-yellow`. `accent-red` and `accent-purple` are for charts and illustration.
- Borders: `line` for hairline dividers, `line-strong` for control borders (inputs, switches, secondary buttons). These meet 3:1.
- Focus: a 2px solid `focus` ring with a 2px offset on every interactive element. Never remove it.

## Type

One family, Lato (Google Fonts, weights 400, 700 and 900), with tabular numerals for amounts (`font-variant-numeric: tabular-nums`).

- `display` (900) for the one headline amount per screen.
- `title` for screen titles, `heading` for section and card headings.
- `body` and `body-strong` for content; service names and amounts in rows use `body-strong`.
- `label` for field labels, stat labels and badges; `caption` for metadata under rows.

## Space, shape and elevation

- 4px base: `space-1` to `space-12`. Screen margin: `space-4` on phones, `space-8` on desktop. Card padding: `space-4` on phones, `space-6` on desktop. Gap between sections: `space-6` to `space-8`.
- Radius: `radius-lg` for cards, sheets and dialogs, `radius-md` for buttons, inputs and rows, `radius-full` for badges, chips and switches. Corners stay close to the original's crisp 4px look, a touch softer.
- Elevation: `shadow-card` for resting cards and `shadow-overlay` for sheets, dialogs and the consent window. No other shadows, no gradients.
- Touch targets are at least 44 × 44px. Button height is 44px (`md`) or 36px (`sm`, desktop toolbars only).

## Layout

- Phone (375px): one column, a bottom tab bar (Home, Subscriptions, Activity, Deals), Reminders behind a bell with a count on Home, and the primary action as a full-width button at the bottom of forms.
- Desktop (1280px and up): a white left sidebar with the logo, Dashboard, Subscriptions, Reminders (with a count), Activity, Deals and offers, Settings, and an "Add subscriptions" button, as in the original Tracsub web screens. Content sits on `bg` with a search bar on top, max width 1120px, in rows of cards that wrap.

## Iconography

No icon set is defined in the sources. Use simple 1.75-stroke line icons at 20px, colored `ink-muted` by default, `primary-text` when active, and status colors next to status words. Each service gets a monogram tile (first letter in `on-teal-soft` on `teal-soft`, `radius-sm`), so demos never show real brand logos.

## States

Every screen needs four states: loaded, empty ("No subscriptions yet. Connect an account and we'll find them."), loading (skeleton rows in `surface-sunken`), and error (a `critical` message with a retry button). Disabled controls use 40% opacity and keep their label.

## Motion

Keep it short and functional: 150ms ease-out for hovers and switches, 250ms for sheets sliding up. Respect `prefers-reduced-motion` by turning off movement and keeping fades.

## Components

- `Button`: primary (teal), secondary (outlined), ghost, and danger. Use one primary per view.
- `Badge`: status in words, with a neutral, mint (drawn in teal-soft), info, warning or critical tone.
- `TextField`: label above, hint or error below, optional prefix ("$").
- `Switch`: on/off settings such as autopay and reminders. Changing autopay opens a confirm step.
- `StatCard`: one number with a label; the `emphasis` card is mint.
- `SubscriptionRow`: a monogram, name, plan, price with cycle, next date and status.
