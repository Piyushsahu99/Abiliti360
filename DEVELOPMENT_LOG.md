# Phase 1 · 12 December 2026

## Environment and installation

Checked GitHub permissions, git ls-remote, README, node -v (24.24.0), npm -v (11.21.3), npm ping and local CLI availability. Cloned main at 9dcb906. Created phase-1-foundation. No pre-existing app or AWS CLI found. Direct Git push dry run lacked terminal credentials. Use the authorized GitHub connector for source updates.

Consulted [AWS Toolkit quick start](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/quick-start.html) and [Amplify agent guide](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html). Used the Codex plugin path, isolated from the user's local setup.

```sh
export CODEX_HOME="$(realpath ../ability-codex)"
codex plugin marketplace add aws/agent-toolkit-for-aws
codex plugin add aws-core@agent-toolkit-for-aws
```

The installation directory was created before setting the variable. [Actual output, enabled flag, marketplace revision, skill checksum and selected reference lines](docs/toolkit.txt). Read the available AWS Core Amplify guidance and inspected the newly installed aws-amplify/SKILL.md and references/core-routes.md. Applied its SPA fallback, build and output settings to amplify.jsonc. Tested local deep links in Vite. The isolated plugin was read directly from disk, without a new Codex session or AWS authentication. No account, billing or deployment verification.

## Development and verification

- Initialized package dependencies with npm install for React, React DOM, React Router DOM, Lucide React, TypeScript, React types, Tailwind CSS, its Vite plugin, Vite and axe-core. Added playwright-core and prettier as dev dependencies. Configured scripts and generated the lockfile.
- Ran npm run dev, npm run build and npm run preview. An early build caught the missing stylesheet during development. Added styles and original SVG. Formatted with npx prettier --write src/* tests.mjs vite.config.ts index.html tsconfig.json package.json.
- System Chromium launcher had no binary and npx playwright-core install chromium --only-shell returned HTTP 403. Used npm install --prefix ../runner @sparticuz/chromium outside the app and extracted the executable via its executablePath() method.
- Final npm ci --offline, npm run build and CHROME_PATH=/tmp/chromium CAPTURE=1 npm test passed. Vite reported non-blocking use client directive warnings from React Router and Lucide. Reviewed desktop landing, dashboard and phone landing captures. CAPTURE=1 writes screenshots to the parent directory.

## 13 December 2026

Standardized the product name as Abiliti360, including the logo, document title, screen reader label, project metadata and local setup instructions. Renamed the assistant to AbilitiAI. The new local preference key starts with default settings. Added browser assertions for the header and tab title.

## Phase 2 · 13 December 2026

Branched phase-2-equipment from f0ccb21. Extracted the shared dialog, added the local catalogue and request tracker, updated privacy wording and documented demo limits. No new runtime dependencies.

Ran npx prettier on the source and tests, npm run build, and CHROME_PATH=/tmp/chromium CAPTURE=1 npm test. An initial exact text selector for the city dropdown timed out. Switched to its accessible combobox role and checked that listing buttons include their visible text. Final build and suite passed with 30 axe scans, 24 routes and no reported violations. Inspected phone and desktop screenshots. Tested no matches, reset, city change, available-only and rental filters, three days at ₹45 per day, reload, acceptance, delivery, return and removal. These are browser simulations only.

## Phase 3 · 13 December 2026

Created phase-3-community from 8f5b4cc. Added src/community for shared board state, profiles, search filters, questions, requests and moderation. Connected the equipment empty state, added tests and updated README, architecture, roadmap and status. No new runtime dependencies.

Ran npx prettier --write on changed TSX, TypeScript, CSS and test files, npm run build and CHROME_PATH=/tmp/chromium CAPTURE=1 npm test. Build passed with existing dependency directive warnings. Browser checks included city opt-in, a reload, invitation withdrawal when hiding a city, resolving and deleting a post, contact rejection, replies, recognition, local moderation, volunteer registration and offer withdrawal. All 45 selected axe scans passed. Inspected desktop and mobile captures. These tests cover browser simulations only.

## Phase 4 · 13 December 2026

Created phase-4-resources from fc612d5. Added the typed resource catalogue, directory controls and official references. Connected four routes and homepage links. Recorded source conflicts and uncertainties in docs/RESOURCE_REVIEW.md. No new dependencies, AWS infrastructure or personal data collection.

Ran npx prettier --write on changed frontend files and tests, npm run build and CHROME_PATH=/tmp/chromium CAPTURE=1 npm test. The first 65-scan suite passed. Added a Hindi keyword assertion and a district fallback link. A text locator matched both the visible heading and the screen reader description, so the assertion now targets the heading role. Reviewed screenshots from desktop and mobile. The browser tests inspect the links in rendered HTML without sending applications or authenticating.

The final CHROME_PATH=/tmp/chromium npm test run passed all 24 routes, catalogue checks and 65 automated axe scans across five screen widths, with no reported violations for selected rules. Manual assistive technology testing remains open.

## Phase 5 · 13 December 2026

Created phase-5-opportunities from 2edddb9. Reviewed campus admissions, housing, tuition, job notices and employer pages. The catalogue keeps source links beside each record. Added education and job filters, an application tracker, preparation guidance, deadline handling and browser tests. No dependencies, cloud resources or credentials were added.

Ran npx prettier --write on src/opportunities, src/main.tsx and tests.mjs. Fixed a TypeScript object separator in the reservation metadata. The production build passed with dependency directive warnings. Ran CHROME_PATH=/tmp/chromium CAPTURE=1 npm test. The first run passed. Reviewed phone and desktop captures, adjusted card layout and sorted notices by approaching deadline, then repeated build and browser checks.

The tests cover five screen widths, larger text, city and source filters, storing and removing a sample role, changing the stage and reloading, and simulated clocks on 13 December 2026 and 1 January 2027 at the closing time. No employer applications were sent.

Final production build and browser tests passed. All 24 routes and 90 automated axe scans across five widths completed with no detected violations of the selected rules. Manual screen reader and real-device testing remain outstanding.

## Phase 6 · 13 December 2026

Created phase-6-learning from aac804d. Added src/learning for four career paths, skills questions, resource links, self-reported progress and simulated mentoring. Connected the dashboard and routes in src/main.tsx. Updated documentation and tests.mjs. No dependency or AWS changes.

Formatted with npx prettier --write and ran npm run build. The build passed with dependency directive warnings. Ran CHROME_PATH=/tmp/chromium CAPTURE=1 npm test. The first run matched both the Discover mentors button and instructional text. Updated the test to select the button by role and repeated the suite. A separate Playwright check confirmed that all three results for Hindi and Text chat support both preferences. Reviewed desktop screenshots.

Production build and browser tests passed. Checked 24 routes and ran 115 axe scans across five widths with no violations detected under the selected rules. Reviewed mobile and desktop captures. Real-device and manual screen reader testing remain outstanding.

## Phase 7 · 13 December 2026

Created phase-7-discovery from 5814e28. Added src/discovery, connected /events and /map in src/main.tsx, extended tests.mjs and updated README.md, docs/ARCHITECTURE.md and PROJECT_STATUS.md. No new dependencies or cloud resources.

Ran npx prettier --write on changed source and tests, npm run build and CHROME_PATH=/tmp/chromium CAPTURE=1 npm test. The browser checks exercise event filtering, saved events after reload, direct venue focus, keyboard marker selection, structured reviews and deletion. The build emitted non-blocking dependency directive warnings.

The initial run flagged marker names at all five widths. Added the visible marker number to each button's accessible name, then reran npm run build and CHROME_PATH=/tmp/chromium npm test. Separately checked the first event start at 10:00 IST on 2 January 2027 with a fixed browser clock. One event had started and nine remained upcoming. Inspected desktop and phone captures.

Final build and browser suite passed across 24 routes. The 130 axe scans across five widths reported no violations under the selected rules. Manual screen reader and device testing remain pending.

## Phase 8 · 13 December 2026

Created phase-8-support from e416172. Added src/support, scripts/jobs.py, scripts/test_jobs.py and src/opportunities/feed.json. Updated routes, filter links, employment directory and local tracker. No AWS resources or new external libraries were needed.

Ran npm run refresh:jobs. The first Eyeway list import retained four recent notices. Cross-checking details revealed three past deadlines. The revised crawler reads detail pages with the published crawl delay and filters dates before importing. The final refresh collected one Eyeway notice, ten India roles from Twilio and fifteen from Razorpay. These counts describe the snapshot only.

Fixed the equipment defaults initializer after TypeScript reported an object called as a function. Ran npx prettier --write, npm run build and CHROME_PATH=/tmp/chromium CAPTURE=1 npm test. The build passed with non-blocking dependency directive warnings. The 24 routes and 145 automated axe scans across five widths passed. Reviewed desktop, Hindi mobile and employer previews.

Ran python -B scripts/test_jobs.py. Corrected escaped newlines in the mock robots file. Three offline tests passed including a simulated timeout preserving prior data. Separately tested nine remote results, imported application persistence, the ADIP link and hiding the Eyeway notice on 21 December with a simulated clock. No real applications or messages were sent.

## Phase 9 · 13 December 2026

Branched phase-9-opportunities from 0e2f3de. Confirmed that phases 1–8 form one history. The separate main branch at 964c826 had a README branding correction. Preserved Abiliti360 in the rewritten README and moved detailed feature instructions to docs/WALKTHROUGH.md.

Ran npm run refresh:programmes. Indexed 11 programme pages. Added the hub, organisation submission form, demo moderation, expiry and filter tests. Formatted TypeScript and CSS with Prettier. Ran npm run build and CHROME_PATH=/tmp/chromium CAPTURE=1 npm test. Fixed a test selector to target the category combobox by accessible name. The final browser suite passed 25 routes and 160 axe scans across five widths. Reviewed desktop and mobile captures. A separate browser check confirmed pending submission isolation, local approval, expiry at midnight IST and removal.

Ran python -B scripts/test_jobs.py and python -B scripts/test_programmes.py. All six offline tests passed, including simulated failures. Build warnings were limited to dependency directives and npm environment configuration. No AWS infrastructure changes or public deployment.

## Phase 10 · 13 December 2026

Branched phase-10-dashboard from 93a6875. Added src/account and connected the dashboard, Account routes, jobs, hub, resources, event bookmarks and application tracker. Updated tests, README and documentation. No new dependencies or cloud changes.

Ran Prettier, npm run build and CHROME_PATH=/tmp/chromium CAPTURE=1 npm test. Reviewed desktop and mobile captures. Updated the saved button accessible name to reflect its visible state, then repeated the build and browser checks. Tested shared job bookmarks, profile persistence, personal dates, read state and a deadline boundary at 18:00 IST on 1 January 2027. A separate fixed-clock test confirmed reminders for a Preparing application and bookmarked event, removal after applying and unbookmarking, and preservation of an invalid stored record.

Final production build and browser tests passed. All 25 routes were checked. The 175 automated axe scans across five widths found no violations of the selected rules. All six offline crawler tests passed.
## Phase 11 · Browser icon · 14 December 2026

Added an Abiliti360 favicon in SVG and ICO formats and linked both from the HTML document head. The ICO is copied to the site root during Vite builds so `/favicon.ico` no longer returns 404. Updated the README and project status. This only removes the missing-icon request; it does not change the app's features or AWS configuration.

Ran `npm run build` successfully. Confirmed the production preview returns HTTP 200 for `/favicon.ico` (`image/x-icon`) and `/favicon.svg` (`image/svg+xml`); the ICO is a valid multi-size icon. Existing non-blocking React Router/Lucide bundler directive warnings remain.

