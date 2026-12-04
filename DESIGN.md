# Design System

## Visual World
**Modern Enterprise Minimalism** — light-first operational workspace built for high-frequency order, inventory, and catalog workflows.

## Color Tokens
- **Primary:** `#2563EB` (`hover: #1D4ED8`, `light: #EFF6FF`, `border: #BFDBFE`)
- **Background:** `#F8FAFC`
- **Surface:** `#FFFFFF` (`secondary: #F1F5F9`)
- **Border:** `#E2E8F0`
- **Text Primary:** `#0F172A`
- **Text Secondary:** `#64748B`
- **Text Muted:** `#94A3B8`
- **Semantic:**
  - Success: `#16A34A` on `#F0FDF4` (`#BBF7D0` border)
  - Warning: `#D97706` on `#FFFBEB` (`#FDE68A` border)
  - Danger: `#DC2626` on `#FEF2F2` (`#FECACA` border)

## Typography
- **Font Family:** `Inter, system-ui, -apple-system, sans-serif` (pinned by product UI/UX spec)
- **Numerals:** `tabular-nums` for stock counters, monetary totals, and ledger deltas
- **Monospace:** Reserved strictly for SKUs, transaction IDs, and technical codes

## Surface & Component Rules
- Elevation via `1px solid #E2E8F0` borders (no ghost cards combining border + wide shadow).
- Card radii: `12px–16px`; controls & inputs: `8px`; status badges: `6px`.
- Browser surfaces: custom `#DBEAFE` / `#1E3A8A` text selection and `#2563EB` `focus-visible` ring.
