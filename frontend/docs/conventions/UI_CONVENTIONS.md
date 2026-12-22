# UI/UX CONVENTIONS — PROJECT-WIDE INTERACTION STANDARDS

This document is the **single source of truth** for visual and interaction conventions across the API Test Pilot frontend (approved under DEC-007). Every prototype, page implementation, and code review reuses these standards instead of inventing page-local treatments.

---

## 1. Canonical Surfaces & Color Roles

Colours come from the Visual Identity Guidelines v1.0 (DEC-018) and live in `design/reference/tokens.css`:

| Role | Token | Dark | Light |
|---|---|---|---|
| Page | `--background` | `#0d1117` | `#ffffff` |
| Card, sidebar | `--card`, `--sidebar` | `#161b22` | `#f6f8fa` |
| Text | `--foreground` | `#e6edf3` | `#1f2328` |
| Secondary text | `--muted-foreground` | `#8b949e` | `#59636e` |
| Border | `--border` | `#30363d` | `#d1d9e0` |
| Action | `--primary` | `#2f81f7` | `#0969da` |
| Text link | `--link` | `#58a6ff` | `#0969da` |
| Error | `--destructive` | `#f85149` | `#da3633` |

- Blue is for actions. Green, amber and red are only for outcomes, always with a label or icon.
- Test states use the `--color-state-*` tokens.

---

## 2. The 36px Control Metric

Controls use the stock shadcn/ui sizes: 36px by default (`h-9`), 40px for the main action of a form (`size="lg"`), 14px medium text. Do not override them.

---

## 3. Focus Affordance

Use the focus styles that ship with shadcn/ui, which take their colour from `--ring`.

---

## 4. Tactile Feedback & Micro-Interactions

- Use the transitions that ship with shadcn/ui.
- Only the sign-in page has an animation, on screens of 1024px and wider (DEC-018).
- Respect `prefers-reduced-motion`.

---

## 5. Radii Scale

`--radius` is 8px. Controls use `rounded-md` (6px), boxes `rounded-lg` (8px) and cards the stock `rounded-xl` (12px).

---

## 6. Card & Container Spacing

Use the stock `Card` parts, which bring their own padding (24px). Page content is centred: `max-w-2xl` for forms, wider for tables.

---

## 7. Responsive Breakpoint

The sidebar becomes a drawer below 768px, as in stock shadcn/ui. Pages must not scroll sideways at 320px and up.

---

## 8. Typography, Numeric Formatting & Code

- **UI Font**: Geist (`var(--font-sans)`), for headings too.
- **Code & Monospace Font**: Geist Mono (`var(--font-mono)`).
- **Page Title**: `text-3xl font-semibold tracking-tight`, through `PageHeader`.
- **Financial / Metric Numbers**: Always use `tabular-nums` wrapped in `<bdi>` (e.g. `<bdi className="tabular-nums">245 ms</bdi>`).

---

## 9. Data Tables & Execution Lists

- **Text Alignment**: Strictly `text-start` for endpoint paths, test names, categories, and descriptions.
- **Row Padding**: `px-3.5 py-2.5` to `py-3` with subtle 1px divider `border-b border-[var(--color-line)]`.
- **Row Density**:
  - Compact: `py-1.5 text-[12px]`.
  - Comfortable (default): `py-2.5 text-[13px]`.
- **State Indicators**: Every row displays a dedicated Status Badge using domain test state tokens.

---

## 10. Component Library Standard (shadcn/ui via TanStack)

- **Official Source**: All production React UI primitives must be sourced from **shadcn/ui** ([https://ui.shadcn.com/docs/installation/tanstack](https://ui.shadcn.com/docs/installation/tanstack)).
- **Component Directory**: Primitives reside under `src/components/ui/` (`button.tsx`, `card.tsx`, `input.tsx`, `label.tsx`, `checkbox.tsx`, `tabs.tsx`).
- **No modification**: Files in `src/components/ui/` stay as published. Style through tokens, or through `className` where a component is used.
- **Version**: shadcn/ui 2.3.0, `new-york` style, for Tailwind v3.

---

## 11. Icon Metrics & Responsive Shrink-Proof Standard

- **Canonical Icon Sizes**:
  - `icon-sm`: 14px (`w-3.5 h-3.5`) for secondary inline badges, small buttons, and table indicators.
  - `icon-md`: 16px (`w-4 h-4`) standard for 36px inputs, buttons, and status icons.
  - `icon-lg`: 20px (`w-5 h-5`) for card headers, banner alerts, and section titles.
- **Mandatory `shrink-0`**:
  - Every icon placed inside a flex row, button, or input adornment must declare `shrink-0` (`[&_svg]:shrink-0`) to prevent squishing or aspect-ratio distortion on compact viewports.
- **Mobile Viewport Auditing (320px - 375px)**:
  - Button text and adjacent icons must never induce horizontal scrolling (`overflow-x`).
  - When viewport space is constrained, prefer responsive truncation or label hiding (`hidden sm:inline` with `sr-only` screen-reader text) rather than allowing elements to expand beyond viewport width. Minimum interactive touch target remains 36px.
