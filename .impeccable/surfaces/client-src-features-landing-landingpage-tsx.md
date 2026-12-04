---
version: 1
slug: "client-src-features-landing-landingpage-tsx"
primary_target: "client/src/features/landing/LandingPage.tsx"
related_targets: []
---

# Surface Brief: CommerceCore Landing Page

## Scope & Mode
- **Route:** `/` (`client/src/features/landing/LandingPage.tsx`)
- **Mode:** Persuade
- **Audience:** Operations managers & SMB e-commerce store owners
- **Primary Action:** Sign in / Launch Workspace (`/login` or `/dashboard` if already authenticated)

## Direction contract

THESIS:
CommerceCore refuses the generic SaaS "hero + 3 icon cards" template by putting the live PostgreSQL Order → Atomic Stock Reservation → Immutable Ledger mechanism directly in the first viewport.

OWN-WORLD:
Light-first Modern Enterprise Minimalism (`#F8FAFC` ground, `#FFFFFF` crisp surfaces, `1px solid #E2E8F0` borders, `#0F172A` primary ink, `#64748B` secondary ink, `#2563EB` primary action, `#16A34A`/`#D97706`/`#DC2626` semantic badges, Inter with `tabular-nums`).

STORY:
An operations manager sees immediately that CommerceCore separates Product, Inventory, Order, and Audit concerns—proving via an interactive simulator that concurrent orders never oversell, cancellations release stock once, and every movement leaves an immutable ledger row—then clicks "Sign In to Workspace".

FIRST VIEWPORT:
Asymmetric 45/55 split at 1440×900: top nav (`CommerceCore` mark, links to Workflow / Modules / API Docs, and `Sign In` button); left 45% has the display headline ("Zero overselling. One ledger for orders and stock."), concise value proposition, primary `Sign In to Workspace` CTA + secondary `View API Docs` link, and RBAC role strip; right 55% holds the interactive `WH-1001` Reservation & Ledger Console with working `Place Order (-1)`, `Ship (-1 On Hand)`, `Cancel (+1 Released)`, and `Concurrent Race` buttons.

FORM:
Command-Center Split-Thesis (position 1 of ordered list; dealt index 7, lead) · seed:339134d58740392f

FINISH:
unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
