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

## Phase 3 amendment

The route shell holds one local community board shared by /community, /assistance and /volunteers. src/community/model.ts stores synthetic examples, viewer changes and preferences for this board in sessionStorage under abiliti360.community.v1. If storage fails, React keeps current changes in memory. A reset restores the examples. The equipment fallback passes a city hint and topic via navigation state. The city is excluded from posts by default. Removing it also clears any simulated invitation.

Matching uses exact city and topic equality, without GPS, scheduling or ranking. Volunteers and authors are fictional aliases. Blocking, reports, helpful marks and offers affect only this demo. Before any live rollout require backend identity, consent records, role and ownership checks, an abuse review process, retention limits and a cost review. No server-side guarantees are implied by browser controls.

## Phase 4 resource directory

A typed local catalogue feeds /schemes, /scholarships, /travel and /rights. All filtering is client-side, without account data, location detection or tracking. Each guide links to the responsible authority. Native disclosure controls expose evidence and application steps. No scraper, automated eligibility decision or application proxy runs. The browser leaves Abiliti360 when the user follows an official link.

## Phase 5 opportunities

The /education and /jobs views share typed records in src/opportunities/data.ts and existing directory styles. Dated notices include an explicit Indian UTC offset and are checked against the device clock on mount and every 30 seconds. A reservation flag requires an explicit seat allocation in a reviewed notice. Undated portals never count as dated vacancies.

The tracker holds a role label, source ID, stage and random identifier in localStorage under abiliti360.applications.v1. It falls back to transient state if the stored list is invalid or a write fails. No CV, credentials, contacts, application forms or status updates go to a server. External links open the relevant institution or provider. No live recruitment feed is connected.

## Phase 6 learning and mentorship

The app shell shares useLearning across the dashboard, /learning and /mentors. src/learning/catalog.ts holds four curated pathways, external links and fictional mentor profiles. The fixed, three-question check puts missed topics first. Five equally weighted checklist items per pathway drive completion. The estimate divides remaining exercise hours by the selected weekly pace, rounding up. No AI model is connected.

The browser stores the selected path, pace, per-path checklists and answers, and structured demo sessions under abiliti360.learning.v1. Do not reorder the catalogue, mentors or quiz choices without migrating the stored indices or changing the storage version. Invalid data falls back to defaults. The learner can remove individual sessions. Clearing that localStorage key and reloading resets all learning data. No account sync is available.

A mentor match means a shared path. Additional filters match language and format. Slots are sample times on future calendar days in India. There is no real calendar, mentor verification, communications service or live captioning. No contact information is requested.

## Phase 7 discovery

The /events and /map routes share a static catalogue in src/discovery/catalog.ts. Each event links to its place by ID. The diagram uses percentage positions in a synthetic neighbourhood with a fixed origin. A distance-sorted list provides the same actions without the diagram. The app uses no geolocation, map tiles or external mapping API.

The browser key abiliti360.discovery.v1 holds bookmark IDs and structured observations by venue. These IDs follow catalogue order. Preserve IDs when modifying the catalogue or migrate the storage key. Observations are kept separate from sample filters. Public sharing would require consent, moderation, source dates and verification.

## Phase 8 · Support and jobs

The assistant matches text in memory and links to existing pages using only catalogue IDs, selected cities, fixed search terms and filter flags. It does not send text to a language model. Only the support page has a Hindi UI switch. Blocked volunteer names are excluded.

scripts/jobs.py uses the Python standard library and fixed HTTPS sources. It reads the public Eyeway jobs page and recent detail pages after robots checks, plus two public Greenhouse job boards. It rejects redirects and unrecognised job links. It persists only titles, area, source URL, a URL-derived ID and dates. No HTML bodies, contact lists, credentials or application submissions are collected. Each provider replaces its batch on success. The script writes a temporary file then replaces the snapshot. Exact URLs are deduplicated. Separate requisitions with identical titles remain distinct.

The frontend consumes the snapshot at build time. Imported records cannot set the reserved flag. Older snapshots are labelled after seven days. Eyeway cards disappear after the reported closing day in India. Application tracker records remain removable if their source disappears. A new provider requires a terms and access review and a parser with offline tests.

## Phase 9 · Opportunity Hub

The hub combines source links at render time. It reuses the jobs, event, education funding and course catalogues and a two-page DEPwD index. Listings without verified dates are for discovery. The default filter excludes fictional events and local submissions. The hub hides past dated notices and events using the browser clock.

The Organization Portal and Administration pages share browser key abiliti360.hub.v1. Only approved submissions appear under Local demo. Duplicate checks compare normalised source URLs or matching organisation and title. Pending and rejected content never appears in the hub. The local review checklist does not establish authority or identity. Production use requires server-side roles and validation, moderation, reporting and audit history. Never treat a submitted link as trusted.

## Phase 10 · Personal dashboard

The provider in src/account/store.tsx keeps a validated browser record under abiliti360.account.v1. It stores profile choices, bookmark titles and URLs, optional follow-up dates and read IDs. Links are resolved against the current catalogue. Removed sources remain as archived titles with a removal control. Invalid stored records are preserved and writes are paused.

Dashboard suggestions use the non-fictional hub catalogue. They exclude saved URLs, filter by selected topics, prioritise matching location text and show up to four cards with category variety. Location is a preference, not a verified availability signal. No GPS, external model or sensitive disability details are used.

The account views also read existing event bookmarks and application stages. Reminders use Indian calendar days and refresh while the account view is open. Precise deadlines retain their published timestamp. A reported closing day with no time prompts a source check. Read state is keyed by resource, reminder type, time and urgency. A new urgency such as Today can become unread again.
