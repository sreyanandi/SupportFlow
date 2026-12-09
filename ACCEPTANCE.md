# Release acceptance matrix

Record a date, environment, observed result and sanitized evidence for each item. Do not paste real complaints, emails, access tokens or credentials. Test data must be fictional. No item below is automatically marked passed merely because code was supplied.

| Check | Method | Gate |
|---|---|---|
| Original six routes and design | Compare current 5173 and built preview at 8091; desktop/mobile; Pixel animations, printer, archive, transitions | Required |
| Build and mocked adapters | npm ci/build; Node tests | Required |
| Gateway authentication | Anonymous 401, customer/customer/staff identities, staff-only 403, staff legacy read | Required |
| Ownership | Existing A-owned ticket is readable by A; B receives 404 for ticket/events/messages | Required |
| Live creation/idempotency | One fictional Case using stable key; retry after simulated uncertain result without duplicate; confirm owner | Required |
| Messaging | Customer and agent on same owned ticket; one send and one reply; mark read; reload; no demo labels | Required |
| Status lifecycle | Staff moves controlled ticket through legal transitions, rejects illegal transition; customer denied | Required |
| Integration | Inspect real events; confirm notification associated with creation and escalation separately | Required |
| Failure handling | Test broker outage/restart, retry/DLQ, SMTP outage, AI fallback in isolated staging; no unrelated data changes | Required |
| SLA | Controlled overdue Case; verify exactly intended status update and recorded notification; scheduler remains disabled otherwise | Required |
| Data recovery | Restore SQLite/ownership, Object Store, broker and CRM test backup in separate environment | Required |
| Production security | TLS, private services, scoped credentials, verified email, role separation, secret/dependency scanning, rate limits, privacy review | Required |
| Load and observability | Load test planned scale; check redacted logs, alerts, timeout behavior and capacity | Required |

Prior evidence: direct MuleSoft GET of existing test ticket returned Escalated; initial Salesforce creation, ML, JMS and SMTP acceptance passed. Customer Firebase login and restrictions passed. Staff gateway GET had 503; a duplicate gateway port was found, but resolution has not been shown. Last Communication screenshot was local demo. Never infer a live pass from a screenshot of demo mode.
