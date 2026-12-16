# Shraddha Portal Design System

Canonical token catalog for new and updated UI. Reuse named tokens instead of arbitrary visual values. If no token fits, explain why and record the new value and intended use here before implementation.

This change defines tokens and a reference page only. Existing components and the global Lato declaration stay unchanged. Poppins is scoped to the design-system tokens and reference page.

## Typography

Poppins with sans-serif fallback; weights 400, 500, 600, 700. Sizes use rem from 12px through 36px.
Available sizes use semantic labels (`xs` through `5xl`) instead of embedding pixel values in token names.

| Token                  | Value                 | Usage           |
| ---------------------- | --------------------- | --------------- |
| --font-poppins         | 'Poppins', sans-serif | Typeface        |
| --font-weight-regular  | 400                   | Body            |
| --font-weight-medium   | 500                   | Labels          |
| --font-weight-semibold | 600                   | Headings        |
| --font-weight-bold     | 700                   | Emphasis        |
| --text-shr-xs          | 0.75rem               | 12px caption    |
| --text-shr-sm          | 0.875rem              | 14px label      |
| --text-shr-md          | 1rem                  | 16px body       |
| --text-shr-lg          | 1.125rem              | 18px supporting |
| --text-shr-xl          | 1.25rem               | 20px card       |
| --text-shr-2xl         | 1.5rem                | 24px section    |
| --text-shr-3xl         | 1.75rem               | 28px heading    |
| --text-shr-4xl         | 2rem                  | 32px display    |
| --text-shr-5xl         | 2.25rem               | 36px maximum    |

| Role token                  | Size            | Weight | Line height | Tracking |
| --------------------------- | --------------- | ------ | ----------- | -------- |
| --text-role-hero            | 2.25rem (36px)  | 600    | 1.15        | -0.02em  |
| --text-role-page-title      | 1.625rem (26px) | 600    | 1.2         | -0.02em  |
| --text-role-section-heading | 1.5rem (24px)   | 600    | 1.3         | -0.01em  |
| --text-role-card-title      | 1.25rem (20px)  | 600    | 1.35        | 0        |
| --text-role-body            | 1rem (16px)     | 400    | 1.5         | 0        |
| --text-role-label           | 0.875rem (14px) | 500    | 1.4         | 0.01em   |
| --text-role-caption         | 0.75rem (12px)  | 400    | 1.4         | 0.02em   |

## Colors

| Token                          | Value   | Usage          |
| ------------------------------ | ------- | -------------- |
| --color-brand-primary          | #4457A5 | Dark Blue      |
| --color-brand-primary-hover    | #38498C | Hover          |
| --color-brand-primary-active   | #2F3E78 | Active         |
| --color-brand-primary-light    | #E9ECF7 | Light          |
| --color-brand-secondary        | #74C7F0 | Sky Blue       |
| --color-brand-secondary-hover  | #57B7E8 | Hover          |
| --color-brand-secondary-active | #3EA6D7 | Active         |
| --color-brand-secondary-light  | #E7F6FD | Light          |
| --color-neutral-text           | #1F2937 | Text           |
| --color-neutral-text-secondary | #4B5563 | Secondary text |
| --color-neutral-text-muted     | #6B7280 | Muted text     |
| --color-neutral-background     | #F9FAFB | Background     |
| --color-neutral-surface        | #FFFFFF | Surface        |
| --color-neutral-border         | #D1D5DB | Border         |
| --color-neutral-divider        | #E5E7EB | Divider        |
| --color-neutral-on-fill        | #FFFFFF | Text on fills  |
| --color-semantic-success       | #15803D | Success        |
| --color-semantic-success-light | #F0FDF4 | Success fill   |
| --color-semantic-warning       | #B45309 | Warning        |
| --color-semantic-warning-light | #FFFBEB | Warning fill   |
| --color-semantic-error         | #B91C1C | Error          |
| --color-semantic-error-light   | #FEF2F2 | Error fill     |
| --color-semantic-info          | #0369A1 | Information    |

WCAG contrast: normal text requires 4.5:1 and large text 3:1. Verified pairs: #1F2937 on white 14.68:1 pass; #6B7280 on white 4.83:1 pass; #4457A5 on white 6.66:1 pass; #74C7F0 on white 1.88:1 fails both text thresholds; #74C7F0 on #1F2937 7.81:1 pass. Use failing pairs decoratively only.

The `-light` semantic tokens are the background of `AppAlert` and other status surfaces, paired with the base token for the icon, title and border. `--color-brand-primary-light` already plays this role for the info tone. They replace `bg-semantic-*/10` opacity tints, which look different on every background, and the `#f0fdf4` and `#fef2f2` literals in `ActionButton`. The base tokens on their own light fill keep their contrast: #15803D on #F0FDF4 4.79:1, #B45309 on #FFFBEB 4.84:1 and #B91C1C on #FEF2F2 5.91:1.

`--color-neutral-on-fill` is for text and icons on a filled brand or semantic background, such as a filled button or a completed timeline step. `--color-neutral-surface` has the same value but names a background, so using it for text would read wrongly and would break if surfaces change. Verified pairs on white text: #4457A5 6.66:1, #15803D 5.02:1, #B45309 5.02:1 and #B91C1C 6.47:1, all passing for normal text.

## Spacing

Spacing uses semantic names (`none`, `xs` through `6xl`) and 4px steps from 0px through 40px.

| Token              | Value |
| ------------------ | ----- |
| --spacing-shr-none | 0px   |
| --spacing-shr-xs   | 4px   |
| --spacing-shr-sm   | 8px   |
| --spacing-shr-md   | 12px  |
| --spacing-shr-lg   | 16px  |
| --spacing-shr-xl   | 20px  |
| --spacing-shr-2xl  | 24px  |
| --spacing-shr-3xl  | 28px  |
| --spacing-shr-4xl  | 32px  |
| --spacing-shr-5xl  | 36px  |
| --spacing-shr-6xl  | 40px  |

## Borders, radius, shadows

Border colors use neutral border and divider tokens.

| Token                     | Value                                                                          | Usage         |
| ------------------------- | ------------------------------------------------------------------------------ | ------------- |
| --border-shr-width-0      | 0px                                                                            | None          |
| --border-shr-width-1      | 1px                                                                            | Standard      |
| --border-shr-width-2      | 2px                                                                            | Emphasized    |
| --border-shr-style-solid  | solid                                                                          | Standard      |
| --border-shr-style-dashed | dashed                                                                         | Dashed        |
| --radius-shr-0            | 0px                                                                            | Square        |
| --radius-shr-2            | 2px                                                                            | Minimal       |
| --radius-shr-4            | 4px                                                                            | Compact       |
| --radius-shr-8            | 8px                                                                            | Control       |
| --radius-shr-12           | 12px                                                                           | Card          |
| --radius-shr-24           | 24px                                                                           | Large surface |
| --radius-shr-pill         | 9999px                                                                         | Pill          |
| --shadow-shr-subtle       | 0 1px 2px rgba(15, 23, 42, 0.08)                                               | Subtle        |
| --shadow-shr-raised       | 0 4px 8px -2px rgba(15, 23, 42, 0.12), 0 2px 4px -2px rgba(15, 23, 42, 0.08)   | Raised        |
| --shadow-shr-overlay      | 0 12px 24px -6px rgba(15, 23, 42, 0.16), 0 4px 8px -4px rgba(15, 23, 42, 0.08) | Overlay       |

## Supporting UI tokens

| Token                   | Value                          | Usage           |
| ----------------------- | ------------------------------ | --------------- |
| --duration-shr-fast     | 120ms                          | Short           |
| --duration-shr-standard | 180ms                          | Standard        |
| --duration-shr-slow     | 240ms                          | Long            |
| --duration-shr-ambient  | 6000ms                         | Ambient loop    |
| --ease-shr-standard     | cubic-bezier(0.2, 0.8, 0.2, 1) | Standard easing |
| --ease-shr-in-out       | ease-in-out                    | Symmetric       |
| --opacity-shr-8         | 0.08                           | Faint           |
| --opacity-shr-80        | 0.8                            | Translucent     |
| --z-index-shr-base      | 0                              | Normal          |
| --z-index-shr-dropdown  | 1000                           | Dropdown        |
| --z-index-shr-sticky    | 1100                           | Sticky          |
| --z-index-shr-overlay   | 1200                           | Overlay         |
| --z-index-shr-modal     | 1300                           | Modal           |
| --z-index-shr-toast     | 1400                           | Toast           |
| --z-index-shr-tooltip   | 1500                           | Tooltip         |

`--duration-shr-ambient` is for slow, looping decorative motion such as the login illustration's float. Transition tokens (120–240ms) are too fast for a loop and would read as jitter. Disable it under `prefers-reduced-motion`.

## Naming and additions

Use semantic names grouped by token type. Prefer existing tokens. For additions, explain why current tokens do not fit, document the value and intended use here, define it in the portal theme, and show it on the reference page. Typography stays rem-based and at or below 36px. Token setup does not migrate existing components.
