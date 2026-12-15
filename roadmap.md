# Roadmap

## Done
- [x] Schema, RLS, RPCs, numbering sequences, audit triggers
- [x] Auth (first user = super admin), role-aware shell, dashboard with live figures
- [x] Registrations, Customers (list + account page), Jobs (list/new/detail, workflow, costing, materials, files), Payments (record/confirm/reject/reverse, receipts, debtors), Assets & stock (items, moves, machines, maintenance), Configs (incl. users/roles, audit log), Ledger, Reports
- [x] Type-check clean; smoke-tested all 9 modules signed in; verified job approve → record payment → confirm → receipt → balance update

## Remaining
- [x] Restyle app to match kimographyxgh.com: logo, dark charcoal + orange + purple, fonts (sign-in page and app shell)
- [x] Notifications — internal bell and automatic alerts implemented; phone placement and error feedback corrected
- [x] Customer messaging layer — queue and history implemented
- [ ] Send customer messages — requires a configured messaging provider
- [x] Secure website lead webhook implemented
- [ ] Connect kimographyxgh.com to the lead webhook — requires changes to that website
- [ ] In-app backups — not built (rely on platform backups)
- [x] Mobile viewport pass on registrations, jobs, payments and assets; no page overflow
- [x] Insufficient-stock production block verified; shared shortage checks cover all production-entry transitions
- [ ] Successful material-consumption flow — requires a dedicated test job and sufficient stock
- [x] Quick error pass: all nine main pages load signed in without browser errors; basic security scan reports no issues
- [x] Confirmation failure stays visible in its dialog with retry available; verified using an intercepted failed response without modifying a payment
- [x] Mobile notification panel is visible and contained at 390px; four stock regression tests pass
- [x] Individual content pages include complete title, description and social-preview metadata
