# EasyPOS design system

The look comes from the Dashboard mockup: white rounded cards, one confident orange, a dark card for the live counters, and soft pastel cards for numbers. The owner wants a colourful look: the page has a soft multi-colour wash (`--gradient-page`), banners use `--gradient-hero`, and number cards and icon tiles are filled with gradients. The mockup is saved in `docs/design/reference/` (`dashboard.png`, and `dashboard.dc.html`, whose inline styles hold the exact values). The values live as CSS variables in `apps/web/src/styles/tokens.css`. **Components use the variables, never a raw colour.**

Spirit: calm, fast, premium. Numbers are the hero. One clear primary action per screen (the orange **New sale** button). Built for a person standing at a counter all day.

## Colour

| Role | Token | Value |
|---|---|---|
| Page | `--color-page` | `#F1F1EE` |
| Card | `--color-surface` | `#FFFFFF` |
| Quiet fill (inputs, tabs, tracks) | `--color-surface-subtle` | `#F3F3F1` |
| Border | `--color-border` | `#E6E6E1` |
| Text | `--color-text` | `#18181B` |
| Secondary text | `--color-text-secondary` | `#6B6B72` |
| Brand (a button, active menu item) | `--color-brand` / `--gradient-button` | `#FF9F43` |
| Brand text and links | `--color-brand-text` | `#B53C08` |
| Brand highlight (fills only) | `--color-brand-bright` | `#FFB366` |
| Button fills: green, teal (Submit), navy, violet | `--color-success-fill`, `--color-teal`, `--color-navy`, `--color-violet-fill` | `#3EB780`, `#11453F`, `#092C4C`, `#7367F0` |
| Dark counter card | `--color-dark` | `#18181B` |

Soft number cards pair a tint with its ink: lavender `#EEEFFC`/`#4146B8`, peach `#FFF1E7`/`#B53C08`, mint `#EBF3EC`/`#2E6B0E`, cream `#FFF7DD`/`#8A5A00`. Status pills pair a fill with its text: Paid green `#84C441`/`#1B3A07`, Held yellow `#F7C843`/`#4A3500`, Refunded and neutral grey `#EFEFEC`/`#45454E`.

### Contrast (measured)

Body text needs 4.5:1. Every pair in the mockup passes except three, which the tokens handle:

| Pair | Ratio | What to do |
|---|---|---|
| `#B7B7BE` on white | 2.0 | Decoration only (chart axis ticks, placeholders). Never for information. Named `--color-text-muted`. |
| White on `#FF9F43` and `#3EB780` | 2.1, 2.5 | Below 4.5. The owner chose the lighter look. Use these only as fills of short, bold button labels; orange and green **text** stays `--color-brand-text` and `--color-success`. |

Colour is never the only signal: a status pill always has a word ("Paid", "Held"), an over-limit bar has a number.

## Type

- **Plus Jakarta Sans** for everything, **Geist Mono** for receipt numbers (`#004812`). Plus Jakarta Sans has no Bangla letters or ৳ sign, so **Noto Sans Bengali** is the fallback in the stack. Check Bangla text and ৳ in every screen.
- Scale: 11 micro, 12 caption, 13 small, 14 body, 15 strong, 18 title, 22 heading, 30 the big figure. Weights 500, 600, 700, 800.
- Headings and big figures use `letter-spacing: -0.03em`. Figures use tabular digits (`font-feature-settings: 'tnum'`) so columns line up.
- Money is shown ৳ with lakh grouping (`৳1,25,000`) by `formatTaka` in `packages/shared`.

## Shape and space

- Radius: panel 22, card 20, control 16, tile 14, small 9, pill 999.
- Space: the gap between cards and the page padding are 14; the padding inside a card is 18; smaller steps 2, 4, 6, 8, 10, 12.
- Touch targets are at least 44px. Every icon-only button has an accessible label.
- Depth is light: the primary button has a thin inner highlight and a soft orange shadow; the chart tooltip a soft dark shadow. Cards themselves have no shadow, only the page-to-card contrast.

## Patterns

| Pattern | Look |
|---|---|
| **Selected chip, range button, page number** | Filled with `--color-brand` with **white** text. Never dark text or icons on an orange or dark fill. The coloured stat cards and icon tiles (`--stat-*`, `--tile-*`, `--gradient-hero`) are dark enough for white text on every part of the gradient. A figure in text colour uses `--color-success` or `--color-brand-text`, not the chart colours. |
| **Toast** | Top right, above everything. Every save says so here: green with a check when it worked, red with an alert mark when it did not. |
| **Stat card** | White card, small label and a percent on one line, a 30px figure, a striped progress bar below (orange, green or yellow by meaning). |
| **Soft number card** | A tint fill, the label in its ink, a bold figure, a small arrow button at the corner. |
| **Counter card** | Dark (`--color-dark`), the counter name, a status pill, who is on it, and its takings at the bottom right. |
| **Bar chart** | Grey diagonal stripes; the selected bar is orange stripes with a dark tooltip (amount, sales count, time). Tabs: Today, Week, 6 months. |
| **Ranked bars** | A thin track, a peach-to-orange fill ending in a diamond marker, the units sold as a bold number. |
| **Sidebar** | White 22px panel: logo tile and name, the store switcher, the menu (the active item a filled orange pill), Others (Help, Settings), the signed-in person at the bottom. |
| **Top bar** | Title and welcome line, a search box (`/` focuses it), notifications with a count, and the one orange **New sale** button. |

## Screens in the mockup

Dashboard: today's sales against the daily target, paid sales, cash in the drawer; the sales chart by hour, week and six months; "At a glance" (customers served, open sales orders, average basket, items running low); counters; recent sales with payment method and status; top sellers. The menu: Dashboard, Register (`F1`), Items, Stock purchases, Sales orders, Customers, Reports, Help, Settings.

## Rules for building screens

1. Use tokens only. A new colour goes into `tokens.css` first, with its contrast checked.
2. One orange primary action per screen.
3. Every list has a loading, an empty and an error state.
4. Everything works at a phone width (a stacked layout), a tablet and a desktop; the sidebar becomes a drawer on a phone.
5. Respect `prefers-reduced-motion`.
6. Bangla and English for every string.
