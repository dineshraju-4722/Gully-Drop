# GullyDrop 2.0 — Design System Specification (`DESIGN.md`)

## 1. Brand Aesthetic & Visual Identity
GullyDrop blends commercial hyperlocal marketplace clarity with neighborhood civic trust. Rather than dark-mode admin templates or neon courier gradients, pages breathe on a warm limestone paper surface (`#FAFBF9`) paired with deep forest slate ink (`#0E1F17`) and calibrated emerald accents (`#059669`, `#047857`).

## 2. Color Tokens

| Token | Hex Value | Usage |
|-------|-----------|-------|
| `--bg-canvas` | `#FAFBF9` | Primary page canvas (public site, auth, marketplace views) |
| `--bg-surface` | `#FFFFFF` | Elevated cards, forms, checkout panels, storefront containers |
| `--bg-footer` | `#0E1F17` | High-contrast commercial footer band |
| `--text-primary` | `#0E1F17` | Headlines, product titles, primary table figures |
| `--text-secondary` | `#4A5D54` | Body copy, subtitles, metadata labels |
| `--border-hairline` | `#E2E8E4` | Card boundaries, dividers, subtle input chrome |
| `--accent-primary` | `#059669` / `#047857` | Primary CTAs, active tabs, verified states |
| `--accent-soft` | `#ECFDF5` | Verification pills, active state chips |
| `--status-warning` | `#B45309` / `#FFFBEB` | Probation caps, low-stock warnings, demo corridor badges |
| `--status-danger` | `#BE123C` / `#FFF1F2` | Suspensions, cancellations, validation errors |

## 3. Typography
- **Display Font (`font-display`)**: `Bricolage Grotesque` (weights 600–800) for hero headings, page titles, and card section headers.
- **Body Font (`font-sans`)**: `Work Sans` (weights 400–600) for readable UI copy and multi-line storefront descriptions.
- **Monospace (`font-mono`)**: `JetBrains Mono` (weights 400–600) with `.tabular-nums` for INR currency amounts, 6-digit OTP codes, route coordinates, order IDs, and status codes.

## 4. Layout & Component Patterns
- **Container Max Width**: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`.
- **Cards**: `rounded-2xl border border-[#E2E8E4] bg-white`, avoiding heavy nested shadows or multi-layer chrome.
- **Interactive Maps**: Leaflet (`OpenStreetMap`) containers with explicit height (`200px`–`480px`), `z-0` isolation, custom DivIcons, and `scrollWheelZoom={false}` on non-modal map widgets so vertical page scrolling stays uninterrupted.
- **Feedback Hierarchy**: Accessible toast notifications (`aria-live="polite"`), skeleton placeholders (`SkeletonLoader`) during async API queries, and explicit confirmation modals (`ConfirmModal`) on destructive actions.

## 5. Accessibility & Motion Discipline
- Minimum `44px` interactive height/tap zones on primary actions and mobile navigation drawers.
- Full keyboard focus outlines and descriptive `aria-label` / `aria-expanded` attributes across accordions, dropdowns, and icon buttons.
- `@media (prefers-reduced-motion: reduce)` honored globally in `frontend/src/index.css`.
