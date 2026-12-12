# Architecture proposal

The current app is a static Vite build. React Router provides history and links. The typed registry in src/modules.ts drives menus, category cards and planned pages. The shell renders the dashboard and reading controls locally. Native details and dialog elements handle disclosure and modal interaction. Tailwind utilities and theme tokens share a stylesheet. Reading choices and demo equipment requests use localStorage. There is no location lookup, account, API, or remote font.

## Hosting proposal for review

This repository began without an Amplify backend. The installed Amplify guidance led to a proposed Gen 3 static hosting configuration in amplify.jsonc. Run npm ci and npm run build, publish dist and use spa_fallback for deep links so JavaScript and CSS still resolve. Verify plan eligibility, region, cost limits and approval before creating anything. No cloud command is part of the local build.

## Later backend decision

Evaluate the requested Cognito identity, AppSync API, DynamoDB records, private S3 photos and Lambda validation against managed Amplify options before committing to a backend. Keep server permission checks per action, role and record owner. Do not mix Amplify generations. Require separate approval for architecture and costs.

- Separate public listings and coarse areas from private requests and time-limited contact consent. Verify provider status on the server. Restrict photos, strip location metadata and audit moderator changes.
- Match by stated need, availability window, service area and user constraints. Rank reviewed sources first, explain reasons and allow an empty result. Consider multilingual Bedrock summaries only with consent and cost review. Never send private addresses to a model.
- Give each network feature loading, empty, retry, failure and success states with live announcements. Handle expired evidence and stale availability explicitly.
- Before launch estimate build, transfer, storage, identity, API, database and inference charges. Record measured usage and costs by date and service, including any credits. No billing data is available in this phase.

## Phase 2 amendment

The local marketplace now also stores demo requests under abiliti360.equipment.v1. The catalogue and validated ticket schema live in src/equipment/catalog.ts. Equipment.tsx filters the sample data and manages the request dialog and tracker. It falls back to transient page state on storage failure. The simulated state changes are controlled by the viewer. A future service must authorize each transition server-side, check availability transactionally and distinguish pickup from delivery. No authentication, API or AWS resource is part of this phase.
