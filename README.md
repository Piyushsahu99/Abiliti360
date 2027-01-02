<img src="public/favicon.svg" width="60" height="60" alt="" />

# Abiliti360

**Find assistive equipment, disability support and career opportunities in India.** Abiliti360 brings public programme links, job notices and accessible learning resources into one searchable web app. Signed-in members can arrange equipment loans and request planned assistance from local volunteers.

**[Open Abiliti360 on AWS Amplify](https://abiliti360.amplify.app/)** · [Dashboard](https://abiliti360.amplify.app/dashboard) · [Review the test evidence](docs/RELEASE_CHECKS.md)

Built for the [AWS Amplify Your Ideas competition](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas) in **Social Good** (`#social-good`). The source code is available under the [MIT License](LICENSE).

## Hynes accessibility assistant

Open [Hynes](https://abiliti360.amplify.app/ai?agent=hynes) from AbilitiAI or chat. Try “learn skills for remote jobs” and switch from the career coach to the skills tutor. The five local tools cover employer notices and interview access requests, role practice and portfolio ideas, DEPwD programmes, equipment comparison and donations, and rail assistance preparation. English, Hindi and Hinglish matching happens in the browser. Practice questions use the English career catalogue. Results depend on published sources. No diagnosis, disability documentation or profile is needed. Voice recognition may use a browser service.

Choose **Get a practice exercise** after picking a topic. With the Gemini assistant configured and VITE_HYNES_API unset, signed-in members can request a fictional scenario, task and sample response in Hindi or English. Only a preset topic and language are used. The assistant shares its existing daily generation limits and caches generic results for 15 minutes per warm instance. No automatic provider switch occurs during a request.

### Bilingual communication cards and ISL search

Visit [Academy](https://abiliti360.amplify.app/academy). Choose a topic or type a word such as `paani`, `पानी` or `watr`. Pick a result to display an English and Hindi message. The 24 cards are authored text aids. They neither translate sentences into ISL nor validate signing. Search uses [fastest-levenshtein 1.0.16](https://github.com/ka-weihe/fastest-levenshtein) locally for spelling suggestions only when no literal match exists. The ESM distribution is vendored with its [MIT notice](src/explore/vendor/fastest-levenshtein/LICENSE.md).

The optional YouTube link searches the channel listed by [ISLRTC in FAQ 20](https://islrtc.nic.in/faq/) using a fixed English keyword. Typed queries stay in the component. Results vary and are not individually reviewed. No video files are copied. This is independent of ISLRTC and implies no endorsement.

### Recovery rentals and shops

[Rent or lend equipment](https://abiliti360.amplify.app/equipment) by area, dates and budget, or switch to member resale. [Shop Marketplace](https://abiliti360.amplify.app/marketplace) is a separate reviewed product directory for shops and manufacturers. See [rental operations](docs/RENTALS.md) for handover checks, single-recipient restrictions, maps and request limits.

### Partner onboarding and pilot scope

The homepage prioritizes equipment, planned assistance, opportunities and accessible learning. Community, product comparisons and games remain under More services. Members coordinate pickup with the owner. A listing does not guarantee delivery or availability.

An authorized representative can open [the organization portal](https://abiliti360.amplify.app/organizations) and sign in or create a member account. Use the NGO, College, Employer or Community group category and provide a public name, city and HTTPS website. One profile per account. A separate moderator reviews the organization before it can submit listings. Use the same website host, an IST deadline, fees and practical access details. Only approved, unexpired listings are shared with members. No identity documents or beneficiary data are requested by this form.

Approved partners can [manage equipment](https://abiliti360.amplify.app/equipment?view=mine) with the same member account. Add one listing per spare item. The inventory summary covers this account’s items only. See [rental operations](docs/RENTALS.md) for booking limits and practice mode.

For a pilot, measure time to approval, published opportunities, accessibility details provided and completed handoffs with partner consent. No scale or impact figures are assumed. The organization portal uses a single consistent DynamoDB GetItem for the signed-in representative. Moderation and published opportunities use separate scans of up to 25 records per request. The browser follows cursors even after empty filtered pages, with a 40-page and 30-second request budget per refresh. It reports failure instead of presenting partial results if the budget is exhausted. This bounds each new request but still reads the whole table across requests. Older clients without a scope keep the previous list behavior. Before national rollout, index published and moderation queues and load-test them.

### Practice room

On [Hynes](https://abiliti360.amplify.app/ai?agent=hynes), open **Practice room**. Switch between a mock interview, workplace communication and Indian Sign Language. Each track has three untimed exercises in English and Hindi. Try answering privately, then reveal an example or practice tip and compare it with your answer. ISL tasks link to the Academy lessons in a new tab. Video playback requires internet access.

The room uses authored prompts and local component state. It has no microphone, camera, answer storage, automated sign recognition or model calls. The separate voice and hosted assistance controls have their own data flows. This feature works without an AWS model entitlement.

### Optional Amazon Bedrock AgentCore integration

The five local tools work independently. A separate Hynes harness uses the US inference profile `us.amazon.ergo-1.0` with five task-specific skill directories under `agents/`. It provides optional exercises, separate from Avi’s Gemini summaries. It does not accept arbitrary questions, contact information, audio or chat history. The signed-in client supplies only a task ID and language. The backend enforces a closed schema, fresh sessions, disabled long-term memory, read-only tool access, a 30-minute warm cache for generic exercises and limits of four uncached attempts per account and 30 total per UTC day. The Git skill source follows the public repository default branch. Review skill changes before merging.

1. Run `node backend/hynes-stack.mjs > /tmp/hynes.json`. Deploy as a separate CloudFormation stack in us-east-1 with the existing PoolId and ClientId parameters and CAPABILITY_IAM. Confirm permission to invoke the US Ergo inference profile and use an SDK with InvokeHarness support. Charges can apply.
2. Check the harness is ready, then run a signed-in POST to the Endpoint output with a Cognito access token and body `{"agent":"skills","lang":"en"}`. Verify a complete exercise and a 401 on unauthenticated access. Never put tokens or keys in the frontend configuration.
3. Set VITE_HYNES_API to that Endpoint only after the test succeeds and rebuild. Leaving it unset uses the configured Gemini option when available. A failed request keeps the local plan and never forwards a question to another model.
4. Run `python -B backend/test_hynes.py` for offline SDK simulations and `npm run build && node hynes-tests.mjs` with CHROME_PATH set to Chromium for browser coverage. Neither test establishes live model access.

## Guest walkthrough for judges

[Try interactive demo](https://abiliti360.amplify.app/ai?demo=1) · [Hindi script, feature boundaries and test notes](docs/SUBMISSION.md)

Avi searches locally. Practice selecting dates, approval, pickup and return with one fictional wheelchair, then check ADIP support. The guided loan only exists in memory. The dashboard and Opportunity Hub share a public index with a labelled fallback for programme dates.

## Historical release check (28 December 2026)

[Phase 62](https://github.com/Piyushsahu99/Abiliti360/pull/65) pinned CI actions and disabled persisted checkout credentials; [Phase 63](https://github.com/Piyushsahu99/Abiliti360/pull/66) refreshed eight dependencies. All five CI workflows passed for each release. Amplify production deployment `y9t8te82jx` SUCCEEDED. The public site and 15 service routes rendered, resource filters worked, and the guest staff gate was present. This is smoke-test evidence, not full WCAG certification. Real multi-user testing, partner verification, reviewed ISL photographs and hosted Bedrock remain pending. See [project status](PROJECT_STATUS.md) for details.

## Try the public demo

No sign-in, AWS credentials or installation required. Start at [AbilitiAI](https://abiliti360.amplify.app/ai) and choose **Kanpur mein wheelchair aur scheme**. Compare the fictional equipment results with a government guide. Then filter [Opportunity Hub](https://abiliti360.amplify.app/opportunities) by **Government index** and **Scholarships**. Save a resource and reload [Saved Resources](https://abiliti360.amplify.app/saved) to see what stays on this device.

| Available today | Scope |
| --- | --- |
| Public directories | Browse schemes, scholarships, colleges, job notices, training and travel guidance. Follow the source for current rules and applications. Imported listings are snapshots. |
| Personal tools | Reading settings, bookmarks, reminders and application tracking stay in one browser profile. Account practice sync is optional. AbilitiAI ranks local examples in Hindi, Hinglish and English. |
| Simulations | Guest community posts, guest equipment availability, offline volunteer examples, mentoring, guest event examples, sample venue reports and offline organisation approvals use demo data. No real orders, sessions, public posts or messages are created. |
| Live services | Signed-in equipment exchange, opt-in Gemini and a scheduled public directory. Check each provider before applying or paying. |

## Interactive learning and equipment

- [Dot Studio](https://abiliti360.amplify.app/games?game=dots) lets you spell five English words in uncontracted Braille. Focus any dot and press 1–6, or tap the numbered buttons. Check letter explains which dots to raise or lower. Listen reads the current step. This exercise resets on exit.
- [Academy](https://abiliti360.amplify.app/academy) has six lesson shortcuts with completion markers. The Braille tab links directly to spelling practice. [Learning Roadmap](https://abiliti360.amplify.app/learning) puts the next task first among unfinished steps and lets you jump to the matching checklist item.
- [Marketplace](https://abiliti360.amplify.app/marketplace) adds twelve equipment types with comparison tips and a shortcut to offer each type. Search for a magnifier, Braille display, communication board, adaptive switch, large-key keyboard, vibrating alert, grab bar, raised toilet seat, wheelchair cushion, talking clock, hearing loop or adapted cutlery. Signed-in rental, donation and product review forms accept these categories. Category descriptions do not imply available stock. See the [WHO reference list](https://www.who.int/publications/i/item/priority-assistive-products-list) for general background.

## Equipment rentals

Sign in and open [Equipment](https://abiliti360.amplify.app/equipment). Choose **List equipment** to offer one item for local pickup. Confirm possession, permission to lend, dates, condition and daily price. A different moderator must publish it from **Review queue**. An expired listing cannot be published or resumed. Under **My listings** the owner can reconfirm dated availability or pause an item. The confirmation records the server date in India. It is a member statement, separate from the staff inspection used for donated items. Never submit test equipment to production. Another member can request available dates for up to 30 days. Use **My listings** to approve pickup and record collection. Use **My requests** to request a return. The owner confirms receipt. Refresh to see changes by another member.

The listed price is per day in INR. Zero means free. The app does not collect payments, verify physical condition or dispatch couriers. For owner-arranged delivery, the owner marks dispatch and the recipient confirms receipt. An owner may explicitly share an approximate location for the active booking; only the owner and recipient can request the latest point, which expires from API visibility after 120 seconds. There is no route history or ETA. See [rental service notes](docs/RENTALS.md).

### Proposed equipment exchange upgrade (pending deployment)

The member equipment screen adds category shortcuts, rent/free lending and resale filters, one-time INR resale price, and pickup/delivery preferences. A completed resale is marked Sold and cannot be resumed or booked again. Payment is not processed by the app; agree a safe handover and verify the item before paying. Approved organization names are captured from the server at listing creation, not from user-entered listing claims. The organization portal supports institutional onboarding; list each confirmed surplus item separately, never total institutional stock. Provider links to Porter and Uber Parcel allow external booking subject to city, vehicle and goods restrictions. Tracking remains manually recorded; the opt-in approximate map is for personal owner delivery only. No courier API, shipment ETA, auto-dispatch or payment integration is claimed. New DigiLocker onboarding is hidden in the UI; in-person review and existing badge privacy/removal controls remain.

Deployment requires updating the existing rental Lambda before releasing the matching frontend. No new AWS resources are needed. Local Python rental tests passed; browser/build verification is required before merging.

## Account and equipment quick start

- Open [Account](https://abiliti360.amplify.app/account). Choose the original sign-in method to keep the same records. When available, **Continue with Google** starts the redirect directly after the on-page disclosure. Email and password still work independently.
- **Divyangjan verification** is optional. Bring the original UDID or Railway Divyangjan card and photo ID to an in-person moderator review. Create the ten-minute code only with the moderator present. Choose **Refresh status** after review. Never upload documents. The separate DigiLocker identity badge does not establish disability or eligibility.
- In Equipment, search using an item and place together, such as `Kanpur wheel chair` or `कानपुर व्हीलचेयर`. Real member listings support sorting by daily price and end date under More filters. Guest examples remain separate.
- **Delete account** opens a separate confirmation. Cancel or Escape preserves profile edits. Only typing `DELETE` enables permanent deletion. Required cleanup must finish before Cognito deletion. Some records may already be cleared if a service fails. Review independent listings, posts and shared tasks first.

Run `npm run test:auth`, `npm run test:providers`, `npm run test:updates` and `npm run test:rentals` with CHROME_PATH set. These use simulated accounts including a cleanup failure and retry.

## Release verification

See [PROJECT_STATUS.md](PROJECT_STATUS.md#release-audit--2526-december-2026) for the current audit, release gates and known limitations. The recovery screen in the audit candidate handles failed page modules without removing the global navigation. It offers a reload or dashboard link; unsaved work may be lost on reload.

With a working Chromium binary, run:

```sh
npm run build
export CHROME_PATH=/path/to/chromium
node resilience-tests.mjs
npm test
npm run test:auth
npm run test:providers
```

The resilience check deliberately blocks a lazy page bundle, verifies the recovery interface, returns to the dashboard, reloads the page and checks Escape/focus behavior in the search dialog. These browser checks are release gates, not a substitute for manual screen reader and signed-in production smoke testing. Always test account deletion with a dedicated synthetic account.

## Account release and shared data

The Phase 12 release includes optional email accounts, verification, password reset, a private profile and self-deletion. Dashboard and Profile link to `/account`. Without AWS settings the app collects no credentials. The [account setup and test guide](docs/PRIVATE_ACCOUNTS.md) covers the isolated Cognito Lite test pool, authenticated staff check, permissions, costs and [mobile preview](docs/account-mobile.png). The test stack is live in us-east-1. Production and shared PR previews are disconnected from it. The public demo stays open to judges.

The [Phase 13 proposal](docs/SHARED_DATA.md) generates an AppSync schema and DynamoDB stack locally. Run `node backend/test.mjs` to check permissions and request construction. Production uses the community subset for questions, replies and reports. Signed-in members can post from /community. A moderator approves questions and replies before other members can see them.

## AWS architecture and deployment

GitHub feeds an **AWS Amplify Gen 3** app in `us-east-1`. Amplify builds the React and TypeScript frontend with Vite. It serves static files over HTTPS. React Router handles navigation and `spa_fallback` supports direct links. CloudWatch collects build logs and a 5% sample of production access requests. The application uses bundled catalogues and browser storage.

1. Run the local build and tests below. [amplify.jsonc](amplify.jsonc) sets the repository root build to `npm ci`, then `npm run build`, with output in `dist`.
2. Push a branch, open a PR and review its Amplify preview. Merging to `main` triggers production automatically.
3. Check the deployment commit, then open and reload a deep link in a fresh browser. See the [deployment guide](docs/AWS_DEPLOYMENT.md) for setup, logs and recovery.

The **AWS Agent Toolkit** marketplace supplied AWS Core 1.4.0 and its **aws-amplify** skill. The build used the skill's Gen 3 configuration and routing guidance to choose the output folder and SPA fallback. [Installation, checksum and usage evidence](docs/AMPLIFY_SKILL_EVIDENCE.md) connects the original setup to the deployed result.

Hosting, Cognito, AppSync, CloudWatch and DynamoDB charges depend on usage and available allowances. **Observed spending** on 28 December 2026: separate account-wide monthly AWS Budgets views reported $0.00, $0.006 and $0.00 actual spend (not additive). Figures can lag and are not an app-specific bill; the exact plan and promotional credit balance remain unconfirmed. See [cost assumptions and checks](docs/COST_TRACKING.md).

## Run locally

Install Git and Node.js 24 with npm. You can explore the bundled data without AWS credentials, API keys or Python.

```sh
git clone https://github.com/Piyushsahu99/Abiliti360.git
cd Abiliti360
npm ci
npm run dev
```

Open the address printed by Vite, usually [localhost:5173](http://localhost:5173). Select **Get started** and open **Opportunity Hub**. Stop the server with Ctrl+C.

## Try these journeys

| Goal | Where to start | What to try |
| --- | --- | --- |
| Personalise the dashboard | [Profile](http://localhost:5173/profile) | Choose interests, location and a reminder window. Return to [Dashboard](http://localhost:5173/dashboard) to see suggested resources. |
| Find support | [AbilitiAI](http://localhost:5173/ai) | Enter “Kanpur mein wheelchair aur scheme” or switch to हिन्दी. Follow a result to a guide or demo listing. |
| Compare resources | [Opportunity Hub](http://localhost:5173/opportunities) | Filter by category and source. Try scholarships, free learning, job fairs or equipment camps. |
| Find work | [Jobs and Internships](http://localhost:5173/jobs) | Compare disability employment sources with explicitly reserved notices. Search for remote roles and save a sample application. |
| Explore local access | [Events and Camps](http://localhost:5173/events) | Open a fictional venue, try the numbered map or equivalent list, and record a private access review. |
| Plan a career | [Learning Roadmap](http://localhost:5173/learning) | Choose a role, take the skill check and request a demo mentoring session. |

See the [feature walkthrough](docs/WALKTHROUGH.md) for equipment requests, community support, college comparisons and other flows.

## Save resources and follow deadlines

1. Choose **Save** on the dashboard, in Opportunity Hub, in Jobs and Internships or on a resource guide. Entries with the same source link share one bookmark.
2. Open [Saved Resources](http://localhost:5173/saved) to revisit a listing or set a personal follow-up date. Event bookmarks appear here too. Use **Manage event bookmark** to change one.
3. Open [Notifications](http://localhost:5173/notifications) to check saved deadlines, personal dates, upcoming demo events and dated jobs you shortlisted or are preparing for. Mark individual reminders or the whole list as read.

Dates use Indian Standard Time. The default reminder window is seven days. A personal follow-up does not change an official deadline. These device reminders stay in the app. Optional account alerts are separate.

Your guest nickname, interests, saved items and read status live in this browser profile. Other people using it can see them. Clearing site data removes them. These demo records remain separate from any private account. They do not sync across devices.

## Publish a member opportunity

Sign in and open /organizations to submit one organisation profile. A different Moderator or Administrator must review it at /admin. Once approved, submit a listing with a deadline and an HTTPS link on the same host. Staff review each listing separately. Signed-in members can find approved, unexpired listings in /opportunities and report issues. Review does not prove affiliation. Applications happen on the external website.

Withdraw listings or close the organisation before deleting your account. These records are separate from Cognito. The service uses the production pool mapping or VITE_ORG_API for a separate deployment. Generate the stack with `node backend/rental-stack.mjs --organizations`. Run `npm run test:portal` with Python and Chromium for simulated role checks. The service scans the table on refresh and is intended for a small pilot.

## Submit and review a sample opportunity without the organisation API

1. In [Organization Portal](http://localhost:5173/organizations), choose NGO or employer. Use fictional details, a link such as https://example.org/sprint and a future closing day.
2. Open [Administration](http://localhost:5173/admin). Inspect the details and choose **Reject** or complete the checklist and choose **Approve locally**.
3. In Opportunity Hub, set **Listing source** to **Local demo**. The default view excludes local submissions and fictional events.
4. Try **Unpublish** or **Remove submission**. Expired entries disappear after the closing day in India. The portal also lets you delete expired local records.

This is a single-browser demonstration. Anyone using the same browser profile can review entries. This opportunity workflow is independent of the authenticated community. Use fictional details and avoid uploading or entering sensitive information.

## How the data works

- **Government index** reads public links from the Department of Empowerment of Persons with Disabilities. Programme pages do not establish current eligibility or open intake.
- **Jobs index** reads India-related roles from selected employer Greenhouse boards. Eyeway remains a separate manual review source. Check dates, accommodations and reservations on the original source. General roles do not imply PwBD reservation.
- **Directory** contains selected courses, guides and provider links. Check the organiser before applying or travelling. The neighbourhood sketch, guest equipment and event examples, and offline volunteer examples are fictional.
- **AbilitiAI** ranks Hindi, English and Hinglish examples using weighted character trigrams and word matches. It displays up to three bilingual guides and links from the directory. It can miss context. Local ranking stays in the browser. Opening the guide can fetch the same public directory for everyone without sending the query. Signed-in members can request a Gemini summary of public guide text. Run `node guide-tests.mjs` on Node 24 to test routing and source references.

### Daily public index

[Jobs](https://abiliti360.amplify.app/jobs) and [Opportunity Hub](https://abiliti360.amplify.app/opportunities) show import dates under **Daily index**. Matches, application tracking and local AI job suggestions use the same feed. The crawler never accepts user URLs. It uses HTTPS with redirects disabled and reads only public records. It checks robots rules on the [DEPwD directory](https://depwd.gov.in/en/schemes-and-services/) and uses the Greenhouse board API for Twilio, Razorpay, HackerRank and Cloudflare. Job links must match the employer path and a numeric job ID. Programme links must match a DEPwD English page. The client independently checks links and timestamps.

EventBridge runs at 06:00 IST daily. Lambda stores up to 300 items per source in DynamoDB. Empty, failed or malformed imports leave the last good batch intact. The [read-only endpoint](https://j98e57z9sg.execute-api.us-east-1.amazonaws.com/index) excludes batches after 72 hours. The frontend rechecks every five minutes while visible. During an outage, dated bundled programme links and editorial resources remain available. Imported job results can be empty. The checks establish source origin only. Individual deadlines, accommodation, eligibility and current stock still need confirmation.

To reproduce, run `node backend/index-stack.mjs > /tmp/abiliti-index.json` and deploy the template with CloudFormation and CAPABILITY_IAM in us-east-1. The production stack is `abiliti360-trusted-index`. Use the Endpoint output in `src/opportunities/live.tsx` and update the CORS origin in the template for a different deployment. An operator can invoke the Service Lambda with `{"task":"refresh"}` to inspect per-source results. Disable the Daily rule to pause imports. Lambda, API Gateway and DynamoDB usage may incur charges.

### Avi privacy and efficiency

[Meet Avi](https://abiliti360.amplify.app/ai) in the voice panel, chat or Hynes. The six portraits respond to app events such as listening, processing, speaking and a microphone check. They never analyse your face or infer emotions. They are bundled locally, with a canvas fallback and reduced-motion support. A silent four-second loop animates Avi in the portrait area while waiting. Listening, processing and speaking use distinct poses, without lip-sync. Pause or resume animation independently of speech. Reduced motion, Save-Data and reported 2G connections start with still art. The clip is decorative and loads only when the panel is visible. The character art and clip were generated in Voyager using GPT Image 2.6 Flare and Seedance 2.6. No Voyager API or extra backend is needed at runtime.

After building, run `node avi-tests.mjs` for mobile playback, keyboard controls and media failure checks, and `node voice-tests.mjs` for simulated speech states.

[Chat](https://abiliti360.amplify.app/chat) has local guidance and an optional Gemini mode for signed-in adults who opt in. The latter sends the current text or transcript and up to two prior Gemini exchanges. Never paste private documents. Browser speech recognition may use an external service. The app does not attach raw audio or the member profile to Gemini. The Lambda caches only successful public guide summaries by language and ordered topic IDs for up to 15 minutes in each warm instance, with 64 entries maximum. Chat bypasses the cache. Uncached generation attempts have daily limits of 10 per member and 100 total. Generate the template with `node backend/rental-stack.mjs --gemini`. Keep the key in SSM SecureString.

### Refresh the offline snapshots

Install Python 3.10+ as `python` or run the scripts directly with `python3`. These optional editor commands require internet access. The scripts use the Python standard library.

```sh
npm run refresh:programmes
npm run refresh:jobs
git diff -- src/hub/programmes.json src/opportunities/feed.json
```

Review the changes and [source notes](docs/RESOURCE_REVIEW.md) before rebuilding. Failed programme refreshes leave the previous file intact. A failed job source keeps its last snapshot while other sources can update. These commands do not update the deployed index.

## Build and test

```sh
npm run build
npx playwright-core install chromium --only-shell
npm test
npm run test:auth
npm run test:rentals
python -B scripts/test_jobs.py
python -B scripts/test_programmes.py
python -B backend/test_indexer.py
python -B backend/test_assistant.py
npm run test:explore
npm run test:matches
npm run test:providers
npm run test:voice
npm run preview
```

The build checks TypeScript and writes static assets to `dist`. Browser tests start a local server on port 4198. Set `CHROME_PATH` to an existing Chromium executable to skip the browser download. The Python tests use offline fixtures.

**14 December 2026** · The production build passed. Fresh Chrome opened all 25 internal pages from direct URLs and restored each on reload. The local Chromium suite passed across five widths with 175 axe scans and no violations reported for the selected rules. All six crawler tests passed. Eight of 100 external URLs needed review, including one railway PDF returning 404. See the [test matrix and screenshots](docs/RELEASE_CHECKS.md) and [build log excerpt](docs/evidence/build.txt).

Accessibility settings include 200% text, high contrast, dark mode, spacious reading and reduced motion. Automated checks cover selected WCAG rules and keyboard flows. On 23 December 2026 a Windows user running NVDA confirmed Dot Studio announced dot buttons, their pressed state and the next target A after entering C. To reproduce, open [Dot Studio](https://abiliti360.amplify.app/games?game=dots), Tab to Dot 1, press Space, Tab to Dot 4, press Space, then activate Check letter. The updated version also associates the first dot with the target and provides keyboard help. Run `npm run test:explore` to check keyboard focus and state. Virtual reader spot checks covered the pad, lesson shortcuts, roadmap, donation and equipment page labels. These checks do not establish site-wide screen reader compatibility. Other hardware and mobile screen readers remain untested.

## Project documentation

The app uses React, TypeScript, React Router, Tailwind CSS and Vite. The local build requires no AWS account.

- [Project status](PROJECT_STATUS.md) · [Architecture](docs/ARCHITECTURE.md) · [Requirements](docs/PRODUCT.md)
- [Development log](DEVELOPMENT_LOG.md) · [Roadmap](docs/ROADMAP.md) · [AWS setup evidence](docs/toolkit.txt)
- [Report an issue](https://github.com/Piyushsahu99/Abiliti360/issues) without personal details or health records.

[MIT license](LICENSE) · External content remains subject to its providers’ terms.

## Volunteer network

Sign in at `/account`. Use `/volunteers` to register an alias and availability. A different Moderator or Administrator can review applications in the Review queue. Approval does not establish identity or background checks. Use `/assistance` for planned, non-emergency requests up to 60 days ahead. Matches require the same city and category and compatible time slots. Availability is not guaranteed. Exam scribe and travel companion are separate volunteer categories; exam authorities must approve any scribe arrangement. Specialist requests support optional allowlisted task type, preferred language and duration (not a guarantee). While open, requesters can reschedule with a revision check. Volunteers can release a future or same-day accepted assignment back to matching; private messages and the previous assignment are cleared. New clients use revision checks when accepting. Groups support discovery by name and show counts of loaded approved posts, not global membership. Members can follow up to 25 public discussion groups across devices using account-private network records (not private group membership). Matched participants can submit allowlisted safety reports to moderators without sharing private chat. Staff can mark reports reviewed and restrict a reported volunteer’s new matching; restoration returns the volunteer to application review. Restricted accounts cannot bypass the restriction by editing registration. Existing accepted requests are not automatically cancelled; use release/cancel as needed. No payments or paid companion booking are provided. Community groups can be opened by city, train or topic; first approved discussion makes a new group discoverable. These additions require deploying the updated network Lambda before releasing the frontend.

An accepted pair can coordinate privately. Messages are cleared on cancellation or confirmed completion. Ratings are available once per completed request. Use Refresh to see changes. The assistance section in `/notifications` shows the latest status per item separately from device reminders. Members can opt into generic account alerts. Pause a profile and close requests before account deletion. Separate network records are retained.

Run `npm run test:network` with Python and Chromium available (set CHROME_PATH if needed). The browser suite uses simulated accounts and an in-memory table. Generate the separate CloudFormation template with `node backend/rental-stack.mjs --network`. Use the network stack only for this template. The web app uses the production endpoint for the production pool. Set VITE_NETWORK_API for a different API Gateway endpoint and configure its origin. The current service scans the table per list request. Add indexed queries and pagination before scaling up.

## Member events and accessibility reports

Sign in at /account, then visit /events or /map. Members can submit public venue information with five access indicators. A different Moderator or Administrator reviews each submission before publication to signed-in members. Use Refresh to load updates. Contributors can remove submissions and staff can remove published entries. Account deletion does not remove listings. Removed items retain a minimal ownership and version record.

The public travel planner includes sourced official directory addresses from ALIMCO and DEPwD (not verified accessibility observations), Google Maps search/directions URLs, with no API key, and a user-triggered OpenStreetMap embedded map with attribution. It never requests browser location automatically. Signed-in members may optionally report public venue coordinates (India bounds, four decimal places, explicit public venue confirmation) and category; coordinates remain pending until approved. Approved pins can be selected on the map, and optionally sorted by straight-line distance using device location in memory only. Location is not sent to the backend or mapping services by the distance sorter. The venue/directions links only send the selected public venue or its reported coordinates, not the device position. Search and routes do not verify an entrance, an accessible route, availability or operator status. The demo neighbourhood remains fictional. Update the existing discovery Lambda before deploying the new map frontend. Confirm access with the organiser. Event times use IST and listings remain in Browse through the event date. There is no ticket booking. The fictional examples remain separate.

Run `npm run test:discovery` with Python and CHROME_PATH. Generate the separate stack with `node backend/rental-stack.mjs --discovery`. The production endpoint is scoped to the production pool in the client. Other environments need VITE_DISCOVERY_API and a matching allowed origin. The initial service scans the table on refresh. Add indexed pagination before high-volume use.

## Caregiver Support

Two verified members can coordinate at /caregivers. The owner creates a one-time invite. The caregiver joins and privately sends the return code back to the owner. Verify the sender before completing pairing within 30 minutes of invitation. If a code is lost, cancel and start again. Never share sign-in codes.

The owner can schedule up to 30 tasks from preset categories. Both participants can update completion. Dates use IST. Refresh for changes. Sharing lasts 90 days from confirmation. Either person can clear the shared board. End sharing before deleting an account. This is separate from profile data and does not provide medical monitoring, guaranteed reminders or delegated login.

Run npm run test:care with Python and CHROME_PATH set to Chromium. Generate the dedicated stack with node backend/rental-stack.mjs --caregivers. Alternate builds can set VITE_CARE_API. Invites and return codes are stored as hashes. The API excludes expired boards immediately and DynamoDB TTL handles later cleanup. The pilot scans the table on refresh and pairing. Index these lookups before scaling.

## Account notifications

The dashboard and /notifications refresh on entry and every two minutes while visible. Refresh updates checks immediately. The header combines device reminders with the last available account count. A direct visit to another page may initially show only device reminders. The inbox shows the latest available state, so short-lived changes between checks may not appear. For optional background alerts, sign in, open /notifications and choose Enable background alerts on a private device. Choose **Test on this device** to request a local notification without waiting for the next check. This checks browser display only. Remote delivery needs a separate test. Turning alerts off removes the subscription. Signing out attempts to unsubscribe before ending the session. Browser site settings can also block delivery.

### Platform totals and browser alerts

The signed-in /impact page separates personal records from totals across accounts. Counts represent current completed requests, returned loans, published replies and completed tasks on unexpired boards. They can decrease after record changes or expiry.

EventBridge triggers the platform Lambda every 15 minutes. The first check after subscribing records a baseline. Later changes to tracked account activity can send an empty Web Push message. The worker displays a generic bilingual notification and opens /notifications when tapped. No private content is included. One browser per account is supported for up to 90 days. Permission, browser support and connectivity affect delivery. Brief changes between checks can be missed.

Generate the CloudFormation template with `node backend/platform-stack.mjs`. Use the Cognito pool and client IDs and existing NETWORK, RENTALS, CARE, COMMUNITY and ORGANIZATIONS table names in us-east-1. Set VITE_PLATFORM_API to the Endpoint output for a separate deployment and review its allowed origins. The production pool uses the deployed endpoint by default. The private signing key stays in the backend table. Keep table access restricted. Scheduled scans can incur AWS usage charges. Monitor duration and read capacity as records grow and replace scans with incremental updates before scaling.

Run `npm run test:updates` for signature checks, totals, member isolation, simulated push subscriptions and inbox accessibility. After building, run `npm run test:push` to test the service worker with a synthetic event and simulated notification API. For real-device verification, enable alerts, select Send test from AWS, check for receipt on the device, wait for a baseline, then change a tracked record from a second session. After the next check, tap the alert and verify it opens the inbox. Disable alerts after testing.

Priority includes pending caregiver confirmation, tasks due today or overdue, equipment requests for lenders, due returns and selected volunteer updates. Opening a link takes you to the relevant service. Updates come from the existing signed-in APIs. Reads can incur AWS usage and should be monitored before scaling beyond the pilot. A failed service is excluded from counts and identified in the inbox.

Assistance read status uses the existing server timestamp. For other account updates the browser keeps up to 2,000 hashed read identifiers per account. Clearing browser data resets those marks. Calendar downloads create independent copies of preset tasks and request a 9 am local reminder. Import and alarm support depend on the calendar. Delete imported copies separately.

Run npm run test:updates, npm run test:network and npm run test:care for simulated browser checks.

## Accessibility Tools

Open /tools or use the accessibility settings dialog. Choose English or Hindi and tap a preset message to show it in large type. Type or paste up to 3,000 characters for a custom message or local speech. The language selector does not translate text. The app does not persist or upload reader text. A compatible device voice is required for audio. Large text works independently.

Run npm run test:tools to check the display, voice fallback and simulated local playback. Confirm audio quality separately on target devices.

## Scheme and job finder

Visit [the finder](https://abiliti360.amplify.app/match) to check six schemes. Answers are optional and stay in page memory. Missing answers remain unresolved. The screening covers selected rules from the linked guides. Verify current intake, documentation, cut-off dates and final eligibility with the issuing authority.

[Job matching](https://abiliti360.amplify.app/match?jobs) ranks matching keywords in English titles or summaries and filters the existing snapshot by location, remote work and reservation information. Signed-in users may choose to fill career and city from their profile. The support selector drafts a question for the employer. It cannot verify accommodations or submit applications.

Choose हिन्दी in the header for translated navigation, core account controls, accessibility settings, finder and impact views. Some workflows, listings and original guidance remain in English. Use [My impact](https://abiliti360.amplify.app/impact) after signing in to see current activity counts. Unavailable services are marked separately. Device demos are excluded.

Run npm run test:matches and npm run test:updates with CHROME_PATH set to Chromium. Bedrock authorization is tracked in PROJECT_STATUS.md.


## Voice and card assistance

Use the microphone link in the header to open [/ai](https://abiliti360.amplify.app/ai). Select a language and press Ask by voice. Recognition starts only on request. Pause or choose Stop listening to submit speech. Escape cancels without submitting. A typed search and screen-reader accessible results remain available without a microphone. Sign in and save your preferred speech language, rate and automatic reading of typed answers on /account.

The guide searches the local catalogue. Browser speech services may process audio or text online. Avoid personal details. An optional Google link sends the displayed question externally only when opened. No transcript history is stored by this feature.

[Card application help](https://abiliti360.amplify.app/ai?guide=cards) links to [UDID applications](https://swavlambancard.gov.in/Applyforudid), [tracking](https://swavlambancard.gov.in/track-your-application) and [Railway Divyangjan ID](https://divyangjanid.indianrail.gov.in/). See the [Railway application guide](https://scr.indianrailways.gov.in/ministry/our-division/preview/1655). The respective authorities control applications and concessions.

## Private staff review

1. At an in-person meeting, a signed-in member consents on /account and generates a single-use 10-minute code. Show the live account screen to the reviewer. Never post the code in community chat.
2. A separate Moderator or Administrator must inspect the holder’s original photo ID and current disability credential, check the issuer using an official verification channel and confirm the member controls the account. Decline unverifiable requests. Do not retain documents, numbers, QR codes or photos.
3. At /staff the reviewer enters only the review code and validity limit and confirms the checks. The member refreshes status at /account. A new code invalidates the previous one. Removal invalidates the status. The server rejects self-approval, expired and reused codes.
4. The platform table stores coded account references, review status, timestamps and a revision. Validity is capped at one year and checked before display. Expired records await DynamoDB TTL cleanup. The review is private. An optional generic badge is available on the profile page. It does not verify editable profile details or enforce one account per person. Application guides remain public. No external DigiLocker integration or automated benefit award is active.

Run npm run build, npm run test:voice, npm run test:auth and npm run test:updates with CHROME_PATH set. These tests simulate speech and account flows. Also test with real speech engines and screen readers before relying on audio alone.

## Support, lessons and games

- [Support chat](https://abiliti360.amplify.app/chat) uses local guide matching with follow-up suggestions and links to community and volunteer assistance. Eight exchanges are kept in page memory. This is an automated guide. No live agent monitors it. Browser speech processing may use an online service.
- [Lessons](https://abiliti360.amplify.app/academy) offers six external YouTube lessons. Video players load after selection. Playback and captions depend on the publisher. The [Braille exercise](https://abiliti360.amplify.app/academy?topic=braille) uses uncontracted English letter patterns. It ignores case, punctuation and spaces. It is intended for introductory learning, not document transcription or tactile instruction.
- [Resource library](https://abiliti360.amplify.app/guides) links to eight government services. The [blog](https://abiliti360.amplify.app/guides?tab=blog) covers jobs, training, scholarships and equipment. Check official notices for deadlines. [AI tools](https://abiliti360.amplify.app/guides?tab=ai) lists external apps and includes a local prompt builder. Pasting the prompt into another service is optional.
- [Learning games](https://abiliti360.amplify.app/games) includes Dot Studio, a five-question Braille quiz and five untimed levels of Word Echo. The dashboard shows six manually checked lessons, the next unfinished lesson, best completed quiz score and highest Word Echo level cleared. A partially answered quiz resumes at the same question. Word Echo restarts with a new sequence at the next unlocked level. Browser progress is visible to anyone using this browser. Signed-in learners can opt into account sync on the dashboard by copying their progress or starting fresh. The separate browser record remains. Reopen the page to see changes from another device. If saves conflict, reload the latest account record before continuing. Under Reset lesson and game progress, choose Delete account copy and stop sync to remove the synced copy on all devices. Speech playback depends on device voices.

Run npm run build and npm run test:explore with CHROME_PATH pointing to Chromium. The test blocks external traffic and checks the selected YouTube embed address. It does not test video playback or speech quality.

## Profile verification and badge

Sign in at /profile to manage badge visibility. Published posts and replies show only a generic account check when the member opts in. The platform API reads owners directly from the community table and checks verification revision, expiry and sharing consent. Refresh the discussion for changes. Open pages recheck once a minute. A badge never authorizes a benefit, identifies a disability or validates a display name.

The optional DigiLocker adapter follows the [API Setu partner specification v2.2](https://cf-media.api-setu.in/resources/DigitalLocker-AuthorizedPartnerAPI-Specificationv2.2.pdf). Before activation, confirm the approved requester contract supports the v1 authorization and token endpoints, S256 PKCE and eAadhaar availability field. Register the exact callback https://abiliti360.amplify.app/profile and limit consent to the account check. Never request document access for the badge. Review retention, region and callback logging with the partner. Exclude query strings and request bodies from logs.

Store the approved client_id and client_secret as JSON in AWS Secrets Manager under abiliti360/digilocker in us-east-1. Keep credentials out of Git, chat and VITE variables. Generate the platform stack with `node backend/platform-stack.mjs --digilocker` for the approved environment and retain existing parameters. Default builds keep the adapter disabled. Verify consent, cancellation, replay rejection, revocation and removal with authorized test accounts before launch.

One-time challenges expire after ten minutes. The server checks token response fields, discards returned identity data and tokens, and keeps an account status for at most 90 days or the shorter reported consent period. Removal clears the local status and badge. A provider account can be linked to multiple accounts. External consent changes are not monitored. Use provider controls to revoke external consent.

## Equipment giving and manufacturer directory

- /donate accepts offers from signed-in members. The family authorizes the donation. Moderators propose a public meeting place and time, the owner confirms or requests a change, and staff mark receipt. Check status on this page before travel. Pickup is manual and depends on local staff availability.
- After physical inspection, cleaning and any required professional safety checks, staff can retire unsuitable equipment or release it for zero-cost lending under My listings. Confirm that the title, city, lending neighbourhood and photo are appropriate for members. The releasing staff account handles bookings. Pickup proposals and donor identifiers stay out of borrowing results.
- /marketplace includes manufacturer links. Additional signed-in submissions require independent staff review. Verify the destination, company, image rights and any commission agreement before approval. Check redirects manually. Only use approved same-host affiliate URLs. Members can withdraw their listing. Guest visitors see the built-in catalogue.
- Manufacturer and retailer reference images load from external hosts with no referrer and have a fallback. Example photos represent a category. Submitted images are reduced in the browser and stored with the record. Never accept photos containing identifying details. Public listing review must include the image. The current paginated DynamoDB scans are for pilot volumes. Monitor read costs before scaling.
- Run npm run test:rentals for booking and donation transitions, hidden pickup details, photo uploads, review controls and affiliate link checks. Deployment uses the existing rentals stack.

### Abiliti360 Second Life

Open /equipment?source=second-life to filter the member inventory to donated equipment. Guests see a sign-in prompt. The donation tracker on /donate shows the current step and next action. The in-app Equipment inbox highlights proposals for donors and pending review, collection or inspection for staff. A revised proposal receives a new read marker. Each update links to the corresponding offer. The lightweight activity response omits photos, pickup places, neighbourhoods and account identifiers. Physical handovers still require staff coordination.

## Homepage and private feedback

The bilingual homepage includes service shortcuts, Second Life, accessibility links, an introduction and developer contact. The /#feedback form offers a suggestion or a review with a required 1–5 rating. Guests can prepare an email and must send it in their own email app. Signed-in members can save, edit and remove one entry of each type. Submissions are private. The staff page shows the newest 100 active entries to moderators and administrators without account IDs. The backend stops displaying entries after 180 days and uses DynamoDB TTL for cleanup. Account deletion clears feedback. Tests use simulated accounts and send no real email.

### Optional Google and DigiLocker sign-in

Email remains available. The account page uses Cognito authorization code flow with PKCE.
Run `npm run test:providers` with CHROME_PATH set for simulated success, cancellation and incorrect state.
These tests do not confirm a provider registration.

1. Check for a pre-existing Cognito domain and any unmanaged client settings before updating the existing accounts stack. Review the change set and retain the current pool and client. For a new prefix set `LoginDomainPrefix`, keep `LoginProviders=Email`, and set SiteOrigin to https://abiliti360.amplify.app.
2. Register the provider callback `https://<prefix>.auth.us-east-1.amazoncognito.com/oauth2/idpresponse`. For Google configure the web OAuth client in Cognito's Google integration. Keep the secret in the provider configuration. For DigiLocker use an approved sign-in integration compatible with Cognito OIDC, named exactly `DigiLocker`. If the approved service only offers document access, leave this off until an approved identity bridge is available. Never reuse the profile verification callback.
3. Require a stable subject and verified email. Map email and email_verified from trusted claims. Do not map documents, groups or custom profile fields. Never merge accounts by email alone. Federated users see a disclosure above the sign-in buttons but do not receive the email registration consent attribute or a disability badge.
4. Once the corresponding pool providers exist, keep the domain prefix and set LoginProviders to Google, DigiLocker or Both. The app callback and logout URL are https://abiliti360.amplify.app/account. Test with a dedicated account, including sign-out, existing email login and account separation.
5. Build with VITE_COGNITO_DOMAIN set to the hostname without protocol and VITE_LOGIN_PROVIDERS set to Google, DigiLocker or Google,DigiLocker. Never put secrets in VITE variables. To disable, remove affected providers from the build and client configuration.

### Current member experience
See [PROJECT_STATUS.md](PROJECT_STATUS.md) for the verified listing, photo, owner-arranged delivery and moderated city/train group rollout evidence. PNR, precise coordinates, unverified badges and fake courier tracking are not collected or fabricated. Real-account, physical-device and issuer/provider checks remain outstanding.


### Support workspace UX

Guests choosing an exam scribe, travel companion or digital access assistance now carry their selected public support category (and optional city) through sign-in. The account redirect accepts only an allowlist of support pages and limited public query fields; it does not accept external URLs. For provider sign-in, the sanitized intent is kept in tab session storage for at most 15 minutes of usable lifetime and consumed on return (or cleared if the sign-in fails to start). No request is sent by selecting a category or signing in. The member confirms all fields and consent before submitting. Member request overview uses counts from the current authenticated response, not invented metrics. Community samples remain fictional and local; travel directions remain external and are not verified accessible routes. The support cards, discussion groups, and source directory use responsive theme-aware surfaces rather than costly blur effects. No backend resource or permission change is required.


### Free tools, learning games and profile trust

Open /guides?tab=free for a curated directory of 18 provider/government and open-source project links, filtered by access needs. The cost field distinguishes open-source/free tools, optional paid features and eligibility-based library access. Original providers were reviewed 27 December 2026; new GitHub project references reviewed 28 December 2026. Links are not endorsements and no third-party content or data is imported. /academy?topic=resources links to free learning and reading guides. /games adds Digital safety, Communication practice and Sequence challenge, with no timers, keyboard controls, textual instructions and immediate feedback. New game scores remain in page memory, not synced account records.

The profile shows account details first and separates photo, document review and browser preferences. Existing generic verification remains opt-in. The new Divyangjan-specific symbol requires a separate explicit opt-in and a valid staff-reviewed disability credential; generic DigiLocker verification is not sufficient. The API checks proof revision/expiry and the share flag on each badge query. Hiding the generic badge also hides the disability badge. No credential type, disability detail or document is published. The updated platform Lambda is required for this new optional badge.

See [Private member chat candidate](docs/MEMBER_CHAT.md) for consent-based direct conversations and real AppSync WebSocket subscription implementation. It is feature-gated until AWS resources, integration tests and deployment are approved.



### Phase 59 — Dashboard, accessible games and community UX (proposed)
- Header leads to Dashboard; guest dashboard/profile retain sign-in and account-security routes. Profile photo upload/removal uses the existing signed-in private photo API, not a public avatar.
- Eight learning activities including a calm memory matching game (3, 4 or 6 pairs, no time limit or sound) and ISL visual practice. Every game has instructions. Memory and sign practice are session-only; not medical tests or therapy.
- ISL practice uses the original public ISLRTC clip ([Additional help](https://www.youtube.com/watch?v=Pgk7goTiMz0)) and official [Module 1](https://www.youtube.com/watch?v=s-4jpblFYQk) / [Module 2](https://www.youtube.com/watch?v=PN-PUV1UTAQ) quizzes. Video is opt-in, not autoplay. Still-image question bank needs reviewed, licensed ISL images; video title can reveal the practice answer. No generated signs or invented gesture labels.
- Member community adds a Groups view, support cards, and distinct discussion/activity/review navigation; existing permissions, review and reporting unchanged. Guest examples remain fictional and tab-local.
- Route prefetch on focus/hover and a static loading placeholder avoid unnecessary loading animations; performance improvement not yet benchmarked. No new dependency or AWS resource. Tests extended in explore-tests.mjs.

Location privacy note: hiding or leaving the page stops device sharing immediately; authenticated keepalive revocation is best effort. If networking or browser shutdown prevents confirmation, the latest point remains inaccessible after its two-minute expiry.

### Community workspace and ISL photo quiz (Phase 61)

The proposed community UI adds a group discovery panel, topic and text filters, ordering by loaded reply counts or date, and a responsive discussion feed. Guest examples remain explicitly fictional and tab-local. Member data continues through the existing moderated API; sorting/searching only applies to loaded results. No new AWS resources are required.

An untimed alphabet photo quiz engine is included, but its image bank remains intentionally unavailable pending human review of the pinned CC0 source and actual image import. See [ISL photo bank](docs/ISL_PHOTO_BANK.md). Do not describe the quiz as live until the reviewed 26-photo manifest is present.

Browser checks cover guest search, fallback behavior, and 360/390/768/1280px Chromium viewport emulation with reduced motion. These are not physical-device tests. Release results are recorded in the PR checks; no production deployment is implied by this branch.

### Free and open-source toolkit — release update

The free resources tab now includes 18 entries (9 with GitHub source links), a GitHub-only filter, an AI and OCR category, and licence/cost/platform labels. New projects are Tesseract OCR, whisper.cpp, Ollama, Kiwix Desktop, Audacity, freeCodeCamp and Oppia. NVDA and Cboard source links are also provided. The directory is navigable without authentication; these are **external resources, not embedded runtimes**, no code or model weights are redistributed, and no new AWS resources are needed. Free software can require hardware, downloads, external accounts, separate model/content permissions, or optional paid services. Check licences and accessibility on the upstream site before using. No third-party account is created automatically. The CI tests count the directory cards, filter by GitHub/open source and AI category, and retain the existing search test. 

Review follow-up: photo quiz distractors and order are randomized once per question; cached images are checked using their intrinsic dimensions; the archive digest is computed using Python 3.10-compatible chunked hashing. The photo quiz still needs an educator-reviewed A–Z photo bank before activation.

### Human-centred home and release workflow (proposed)

The home page includes three clearly labelled example situations for equipment, exam/travel assistance and education or employment. These are not testimonials, user counts or verified outcomes. Existing English/Hindi, keyboard and accessibility settings remain in place. Use one active feature release PR per release batch, consolidate compatible documentation into it, preserve branch history, and merge only after CI and preview checks. Do not delete production deployments or unmerged work; retire only confirmed merged preview aliases after review. Backend changes must be deployed compatibly before dependent frontend changes, and authenticated flows must be tested separately.

## Inclusive events, education and careers discovery

The Opportunity Hub includes source/category filters and shortcuts for dated
organiser notices and a reviewed disability-sector directory. The directory
covers workshops, camps, skills, competitions, books, entrepreneurship,
certification, placement support and government/NGO recruitment. It is a set
of provider entry points, not a promise of open registration or proof of venue
accessibility. Existing member-review and fictional listings remain separate.

The existing trusted-index Lambda uses five
fixed public organiser pages (APD, Vision-Aid, EnAble India, DEPwD and
AssisTech Foundation), observes robots rules, and extracts structured Event or JobPosting
notices with explicit dates. It does not follow arbitrary links or scrape
accounts. Same-origin HTTPS links, expiry, cancellation, bounded response
size and deduplication are checked, then the client independently validates
records. Pages without supported structured notices may return no results.
No fees, reservations or accessibility claims are inferred. Verify all details
with the original organiser before applying or travelling.

Run `npm run test:inclusive` for offline parser checks and `node inclusive-client-tests.mjs` (Node 22.18+ or 24) for client filtering and fallback checks. The existing
CloudFormation template generator (`node backend/index-stack.mjs`) includes
the crawler extension; Phase 70 production needs a reviewed update of the existing
`abiliti360-trusted-index` stack before dated imports appear. No new persistent
AWS resources or IAM privileges are defined by this change; extra scheduled
HTTP requests and DynamoDB reads/writes can affect usage costs. Do not describe
this extension as deployed until the stack update and live endpoint are checked.

Phase 70 adds four narrowly scoped source adapters for dated visible-text notices:
GiftAbled Delhi Job Fair, Abilities India Expo job fair, IAAP India conference and
NPTEL Digital Accessibility. The existing daily refresh schedule, robots policy,
bounded requests and narrow IAM permissions remain unchanged. The adapters
reject missing or conflicting labelled dates and never extract applicant details.
Free registration and free learning are separate from certification, travel, or
other costs; uncertain fees remain unknown. The hub adds dated-only and
explicitly-free filters and sorts dated results by closing day. Four editorial
notices checked against original pages on 29 December 2026 are separately
labelled; a fresh successful crawl supersedes them (including empty results),
and they stop appearing after 5 January 2027 or their earlier end date.
These adapters need a successful production refresh before claiming automated
coverage. Tests use minimal synthetic HTML fixtures, not live crawl evidence.
Provider links: [GiftAbled](https://jobs.giftabled.org/job-fair/),
[Abilities India Expo](https://abilitiesindiaexpo.com/programs/job-seeker/),
[IAAP India](https://iaapchapters.org/india/events/digital-inclusive-tech-india-conference-2027/),
[NPTEL](https://nptel.ac.in/courses/107106858?semester=jan2027).
