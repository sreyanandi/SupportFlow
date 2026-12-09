# support/flow — The Midnight Support Station

A customer-support and ticket management application combining a cinematic React frontend with a contract-first enterprise integration backend. Pixel, a custom animated SVG mascot, guides the customer through complaint registration, receipt generation and support conversations.

## Six stations
| Station | Route | Responsibility |
|---|---|---|
| Support Station | `/` | Complaint entry and classification |
| Ticket Printer | `/ticket/:ticketId` | Confirmed ticket receipt, barcode and print/export |
| Ticket Archive | `/archive` | Search, filter, lifecycle history and authorized ticket access |
| Integration Engine | `/integration` | Recorded backend events in live mode; explicitly labeled simulation in demo mode |
| Communication Station | `/communication` | Ticket-specific customer–agent conversations |
| Mission Control | `/mission-control` | Staff operations and support analytics |

## Architecture
```mermaid
flowchart TD
  UI[React / Vite / Pixel] --> GW[FastAPI security gateway]
  UI --> FB[Firebase Authentication]
  GW --> FB
  GW --> M[MuleSoft APIkit / RAML / DataWeave]
  M --> AI[Python TF-IDF / Logistic Regression]
  M --> SF[Salesforce Cases and queues]
  M --> OUT[Persistent notification outbox]
  OUT --> JMS[ActiveMQ / JMS worker]
  JMS --> SMTP[Local SMTP capture]
```

The frontend retains a separate local demo, while live mode verifies Firebase identity, enforces ticket ownership and uses the enterprise API. The current AI dataset is synthetic; model quality on real complaints is not established. SLA values are configurable business targets, not delivery guarantees. Local SMTP is Mailpit, not customer email delivery.

## Quick start: public-safe local demo
Prerequisites: Node version compatible with the checked-in Vite package, npm, Git. From `frontend`, use `npm ci`, then `npm run dev -- --port 5173 --strictPort`. Live authentication is disabled by default without a local environment file. The release snapshot uses `/api/v1` so live mode must be served through the same-origin proxy in the runbook, not directly through this dev command. Do not copy private service credentials into the browser environment.

## Local enterprise integration
Follow `PRODUCTION_RUNBOOK.md` for the existing local backend and private staging process. Preserve the Phase 11–14 corrections and use the original working environment. Mule EE deployment and Salesforce production access require appropriate licensing and configuration. A fresh clone needs a separately configured Firebase project, Salesforce org, broker, SMTP service and Mule runtime; no production secrets or customer database is included.

## Tests
From the repository root: `node --test tests/live-api.test.mjs tests/live-operations.test.mjs`. These test the adapters, not the entire enterprise system. Build with `npm ci` and `npm run build` in `frontend`. Python gateway and AI tests require their existing respective environments. See `ACCEPTANCE.md` for end-to-end gates.

## Evidence and limits
Real Salesforce Case creation, escalation, ML-assisted classification, JMS publication and local SMTP acceptance have been observed in local development. Firebase customer sign-in and several authorization checks have passed. Live staff access through the gateway, complete ownership verification, frontend live end-to-end testing and reliability scenarios require confirmation on the installed project. Do not claim production readiness or a deployed live service until validated.

## Security and data
Never commit service account JSON, OAuth client secrets, development tokens, private SMTP credentials, real ticket data, database files, backups or logs. Use a secret manager for deployments, scoped identities and separate test/production environments. Report vulnerabilities privately. Review licenses for fonts/assets and dependencies before publishing.

## Phase 18 release process
See PORTFOLIO.md for the CI build and manual Hosting deployment. The earlier staff/ownership uncertainty above was superseded by a later local read-only acceptance run (21 checks passed). Full live browser workflow, automatic SLA, recovery and production readiness remain unconfirmed.
