# Abiliti360 · 28 December 2026

[Public app](https://abiliti360.amplify.app/) · [Production evidence](docs/AWS_DEPLOYMENT.md) · [Test matrix](docs/RELEASE_CHECKS.md) · [Cost tracking](docs/COST_TRACKING.md)

## Phase 63 — verified production release (28 December 2026)

- [Phase 62 security hardening](https://github.com/Piyushsahu99/Abiliti360/pull/65) and [Phase 63 dependency refresh](https://github.com/Piyushsahu99/Abiliti360/pull/66) merged; both sets of five CI workflows passed. The exact production merge [commit](https://github.com/Piyushsahu99/Abiliti360/commit/db966478555c487131d0aaf1dd2e93cc4c4e3614) was deployed by Amplify Gen 3 as `y9t8te82jx` (SUCCEEDED). Phase 62 deployment `gc2to07xki` also succeeded. The original Dependabot PRs #61–63 were closed as superseded, not merged independently.
- Live production smoke test: homepage and 15 directly navigated service routes rendered with expected H1s, no observed error pages; the public resource library showed 18 entries and 9 with the GitHub-only filter. Guest administration required staff sign-in. No app-origin error was observed in the inspected console. This is a route/UI test, not a full accessibility certification or API penetration test.
- Previous Phase 62 live test: Google OAuth returned to a verified signed-in member; separately, an explicitly approved Moderator role assignment was checked through Cognito and the refreshed staff dashboard rendered. No privileged member records were modified. No Administrator role was granted. Full member-to-member messaging, account deletion, and moderation actions remain separate tests.
- Read-only Bedrock availability check: Nova Lite, Nova Micro and Nova 2 Lite returned AVAILABLE region status, but NOT_AUTHORIZED for inference access in us-east-1, us-east-2 and us-west-2. No inference call or new AgentCore runtime was attempted. Keep Gemini/local guides enabled; AWS authorization and AgentCore quota remain separate blockers.
- No new paid AWS infrastructure was provisioned by these releases. The latest account-wide budget views on 28 December returned $0.00, $0.006 and $0.00 USD actual spend; these are separate views, not additive or an app-specific bill. Promotional credits not rechecked. See [cost tracking](docs/COST_TRACKING.md).
- DigiLocker remains an optional, disabled adapter pending partner approval and credential setup; reviewed ISL photos and physical-device tests remain open. No claim of completed government identity verification or production ISL photo bank.

## Phase 62 — historical public release audit and CI hardening (28 December 2026)

Production baseline: [Phase 61 merge](https://github.com/Piyushsahu99/Abiliti360/commit/690b234757db250ae216b839e03e8705c8166266), Amplify production deployment `5ky0y04v3o` SUCCEEDED. This was the baseline before Phase 62 and 63, superseded by the verified release above.

Fresh guest browser audit (direct URLs, waiting for each lazy page's visible H1): **27/27 rendered** without an observed application-error or not-found screen. Routes: dashboard, community, equipment, marketplace, academy, games, opportunities, ai, account, assistance, volunteers, guides, settings, chat, profile, travel, map, education, jobs, learning, mentors, scholarships, events, donate, caregivers, organizations, admin. Home also rendered. Admin showed staff sign-in only; no guest staff records were displayed. This is UI access-gate evidence, not a substitute for an authenticated API authorization test.

- Email sign-in and registration forms rendered; Google button appeared enabled. Real sign-in, verification-email delivery, account deletion and authenticated member/administrator actions were not exercised in this audit.
- High contrast, 200% text and reduced motion preferences persisted across a fresh route navigation; reset restored Light, 100% and System. These are browser-local preferences, not account-sync proof.
- Guest dashboard explicitly labels its device-local data; community sample personas remain fictional and cannot be contacted.
- This PR proposes replacing floating GitHub Actions v4 references in five workflows with full commit pins resolved from the official checkout/setup-node v7 refs, and disabling checkout credential persistence in all five. Existing read-only workflow permissions and test commands stay unchanged. Dependency updates must pass CI and review before merging; no AWS infrastructure changes.
- Real ISL photos, physical-device and logged-in multi-user tests remain open; external assistive software links are not native integrations.

## Owner location — deployed (PR #48)

[Rollout evidence](https://github.com/Piyushsahu99/Abiliti360/pull/48#issuecomment-8094503080) records merge commit `a530fb0668ad463f96d4f5f03601487145bece04`, Amplify production deployment `dcdl7sq8ec` SUCCEEDED, rental stack UPDATE_COMPLETE, Lambda Active/Successful and [CI run 51955639285](https://github.com/Piyushsahu99/Abiliti360/actions/runs/51955639285) with four passing jobs. This is the dated rollout record, not a fresh AWS console check.

- Owner opts in per dispatched booking. Foreground updates are rounded to ~100 m and sent at most once every 30 seconds; viewing is limited to booking owner and recipient, verified by the server. No automatic courier assignment, ETA or route history. Optional external map link opens only on click; it discloses coordinate sharing.
- Latest point lives in existing platform TTL table under a delivery-specific key; expires from API visibility after 120 seconds. DynamoDB TTL asynchronously removes expired items (not a guaranteed two-minute physical purge). Stop removes coordinates via a conditional tombstone; completion immediately prevents API reads and writes. Browser hiding/unmount stops updates best-effort; any last point expires.
- The rollout record confirms narrow PutItem access to delivery:* keys in the existing verification/TTL table with no resource additions or replacements. Normal read/write usage costs can apply. Physical-device and real-account validation remain outstanding.
- Follow-up candidate: clear a recipient's displayed coordinates and stop polling when the page is hidden or abandoned; require an explicit action to resume. Disable restart while an owner stop request is pending. Added a simulated browser regression; see this PR's CI before merging. No backend or AWS permission change.

## Moderated group refresh — deployed (PR #47)

Build commit `1e7850cad7f3204ca192e7e5ec2bade090f3e0b9`; Amplify production deployment `zsje2tcb3q` SUCCEEDED. All four release CI jobs passed.

- Opt-in refresh every minute for an opened city or train discussion, only in the foreground. Pauses during composition or pagination, stops on a read failure or when leaving the group, and preserves moderation. Not instant chat and not a private room.
- Uses existing AppSync queries. No additional AWS infrastructure required; extra requests may incur normal usage charges.
- Cognito production audit (26 December): email is the sole auto-verified attribute; phone_number is optional, SMS configuration absent; Google is the only configured identity provider. Separate SMS setup and DigiLocker requester approval remain required. Secure PNR and live courier integrations are not active.

## Account, equipment and group experience — deployed (PR #46)

Release commit `31ee7208fe27f5854bbbac354bc9acf660cf973c`; Amplify production deployment `cce4qb8fqf` succeeded. Platform, rental and community stacks reached UPDATE_COMPLETE. All four CI jobs passed. Public smoke test covered home, account, dashboard, profile, community and equipment. Authenticated member tests remain outstanding. [Rollout record](https://github.com/Piyushsahu99/Abiliti360/pull/46#issuecomment-8093901816).

- Successful email or configured OAuth sign-in returns members to the home page; account settings remain accessible. Email verification comes from Cognito. The account is not publicly editable; only the UI wording is simplified.
- Optional profile avatar is a bounded, metadata-stripped JPEG saved under the authenticated user's hashed identifier in the existing platform table. It is removed with account deletion. Requires platform Lambda update. No public photo disclosure or identity inference.
- Verified equipment eligibility checks current reviewed disability / DigiLocker proof, or approved organization record. Existing listed records and active bookings remain; new listings, publication and resume require current evidence. Requires rental Lambda and narrow GetItem grants on the existing proof and organization tables.
- Equipment tracking supports optional owner-arranged delivery: preparing, owner confirms dispatch, recipient confirms receipt, then existing return workflow. No automatic driver assignment, GPS or ETA. Location permission is opt-in and uses approximate Kanpur/Lucknow city filtering on the device; no coordinates are stored.
- Moderated group discussions use the existing shared post region field (city or train number + journey date). These are not private membership rooms or real-time chat; no PNR lookup. The resolver rejects long digit sequences and contact details in new posts/replies.
- Phone OTP, issuer onboarding, private room membership and secure PNR or courier/GPS integration need separate provider setup, further tests and approval before any billable resource.
- Backend rollout to existing platform/rental/community stacks completed before frontend merge; no new billable infrastructure provisioned.

## Session and member experience follow-up (release candidate)

- Missing Cognito profile attributes now fail closed without signing out a member. Account, dashboard and community expose a retry; session/profile waits have a 15-second bound; verified profile data is still required, and explicitly unverified email still results in sign-out. Session-only credential storage and AWS token lifetimes are unchanged.
- Dashboard links display real saved-item and unread counts and direct access to support chat. Private profile shows optional field completion; this is not identity verification.
- Community keeps previously loaded results during a same-view refresh failure, clears results when switching visibility scopes, and filters only the loaded discussions. Existing moderation and backend permissions remain unchanged.
- Avi distinguishes failed session checks from actual guest access, uses configured Cognito session access, and offers clearer chat guidance. Gemini remains opt-in; local guides remain available.
- Regression coverage added for incomplete profile recovery, mocked refresh-token renewal, community filtering and refresh failure. Real-device/session verification is still required; no AWS resources or settings are changed in this candidate.

## Release audit — 25–26 December 2026

Baseline: GitHub main at `3f55627720d7b30ca8ed73fb5fc057c34bbe2161` (PR #43). The eight edited existing files were verified against their GitHub blob hashes before editing. Earlier sections below are historical, not current release claims.

**Verified in production (read-only):** home, account and equipment routes render. The account presents Google and email options; the guest equipment page clearly marks its six Kanpur examples as fictional and requires sign-in for real listings. No real account, listing, review, or deletion was created. Cloud configuration confirms the existing Amplify Gen 3 app in us-east-1, main push trigger, scoped execution role, five-percent access-log sampling and skew protection. The deployment-list API was unavailable, so the exact running revision was not independently confirmed.


**AWS stack inventory:** 12 Abiliti360 stacks are CREATE_COMPLETE or UPDATE_COMPLETE, including production auth, community, rentals, network, discovery, organizations, caregivers, platform, Gemini and the trusted index. Two stacks are ROLLBACK_COMPLETE: the historical auth test and Hynes. Hynes failed because the Bedrock AgentCore Runtime `maxAgents` account limit was exceeded (HTTP 402); do not enable its hosted endpoint or retry provisioning without quota resolution and approval. Stack completion does not prove endpoint health.

**Changes in this candidate:** a failed route or lazy asset now leaves the navigation available and renders a Hindi/English recovery screen rather than a blank app; reload is explicit and warns about unsaved edits. Dialog titles use unique IDs, Escape invokes the component close handler even from a populated search input (with focus restored), and the close button cannot submit its parent form. Route loading messages and equipment filter labels are localized without changing query/filter values. Staff requests have a 15-second fetch timeout. The daily opportunity index retries after unsuccessful HTTP responses instead of caching a failed response as a valid empty result, and an inactive index is not reported as loading.

**Verification:** TypeScript and Vite production build passed; 11 Python unittest cases, packaged assistant/Hynes/indexer assertions, 23 shared-data model policy checks, five Node backend suites (feedback, identity, platform, practice, trust) and six crawler tests passed. GitHub Actions [release verification run #11](https://github.com/Piyushsahu99/Abiliti360/actions/runs/51916768972) at `644582fb1c7dcce2f039d95f49369d22f33ae009` passed all four jobs (guest, accounts, resilience and backend). Guest coverage included 33 routes, responsive navigation, community and marketplace examples, resource filters and 180 axe scans with no reported selected-rule violations. Simulated Cognito flows and nine account axe scans, Gemini consent and voice isolation tests passed. Resilience tests verified failed lazy-route recovery via dashboard and reload, the dialog title relationship, keyboard activation, search results, Escape dismissal and focus restoration. Real signed-in and device/provider tests still need separate verification. The live guest smoke check covers the existing release only: the caregiver route opened with a search dialog and a wheelchair query returned equipment and marketplace links. This audit is not a penetration test, WCAG certification or measured performance benchmark.

**Release gates and remaining work:**

| Priority | Item | State |
| --- | --- | --- |
| Critical | Regression browser tests, signed-in Google/email, cancellation and deletion failure/retry | Automated guest and simulated account regressions passed; real signed-in Google/email and deletion retry still need a consented isolated test member, not an existing user's account. |
| Critical | Full account erasure and retention review across independently managed community, rentals, tasks and organization services | Not verified. The current confirmation describes partial cleanup and independent records. Do not claim comprehensive erasure. |
| Critical | DigiLocker partner onboarding / issuer confirmation | External approval and credentials required; manual review remains clearly separate. No fake badge. |
| High | Live accessibility checks with screen reader, physical phone, high contrast and keyboard | Guest page accessibility tree seen; manual assistive technology testing outstanding. |
| High | Production security and availability | Review role policy scope, actual API authorization, service logs, dependency advisories, CSP, rate limits and cost alerts; not fully verified here. |
| High | Real equipment and provider onboarding | Needs inventory, partner consent, staff moderation and pickup process; guest data stays fictional. |
| Medium | Model access and opportunity freshness | Bedrock authorization and end-to-end provider health still require live verification. |
| Medium | Performance | Lazy-route recovery added; collect real loading timings on mobile before claiming a speed improvement. |

No new AWS resource, IAM change, database mutation, paid infrastructure or production release was made in this audit. The tested source revision passed browser regression checks. A production merge still needs explicit approval; verify deployment and live smoke tests after the merge.

## Voice and document review

The assistant supports speech input where available, typed queries, spoken guide summaries, profile preferences, card guidance and optional external searches. Members with an active in-person attestation may opt in to a generic community badge from /profile. The DigiLocker account check is gated on partner credentials. No automated issuer API, face matching, government eligibility decision or payout is implemented. Do not use the private status alone to authorize a benefit.

## AWS access blocker

- [ ] Restore Bedrock access. On 18 December 2026 Nova Lite Converse returned ValidationException (Operation not allowed). GetFoundationModelAvailability reported NOT_AUTHORIZED in us-east-1 for Nova Lite, Nova Micro, Nova 2 Lite, GPT-OSS 20B and Gemma 3 4B. Investigate account authorization with AWS before enabling hosted answers. Local search and speech controls work independently.
- [x] Added an opt-in Bedrock guide summary path with isolated model region selection, local fallback and simulated tests. Live regional access and deployment remain unconfirmed. See docs/AWS_DEPLOYMENT.md.

## Personalisation and impact

The scheme and job finder, Hindi interface for core journeys and personal impact dashboard use the existing catalogue and signed-in services. The impact view counts completed support requests, returned equipment, published replies and completed tasks on active boards. Signed-in members also see separate platform totals refreshed every 15 minutes. Hindi labels now cover additional account, community, equipment, opportunity and support screens. Some dynamic messages and original source content remain in English.

The platform stack provides opt-in browser alerts. Automated tests cover the subscription controls with a simulated browser push service. Delivery to a real device still needs verification. Device-only reminders stay in the app.

## Equipment release

Signed-in members use [equipment rentals](docs/RENTALS.md) with moderated listings, pickup approval, collection and return tracking. Guests use the fictional catalog. Payment and delivery services are outside the current release.

## Earlier community release

The signed-in dashboard reads the Cognito profile. Community uses a separate AppSync and DynamoDB stack for moderated questions, replies and reports. Signed-in equipment rentals and volunteer matching use separate API Gateway, Lambda and DynamoDB stacks. Signed-in organisation profiles, staff review, opportunity publication and reports use a dedicated API Gateway, Lambda and DynamoDB stack. Offline builds retain the local demo. See [community setup](docs/SHARED_DATA.md).

## Earlier Phase 13 draft

[PR #8](https://github.com/Piyushsahu99/Abiliti360/pull/8) merged into main and Amplify deployed cf2c7c5. The account screen is disconnected in production. The separate Cognito test stack remains provisioned with zero test users at cleanup. The us-east-1 inventory showed no AppSync APIs or DynamoDB tables.

The [shared data proposal](docs/SHARED_DATA.md) covers 23 models. Local policy tests, GraphQL schema validation with AWS scalar declarations, the AppSync base ESLint rules and CloudFormation lint passed. Live shared-data permissions, migration and frontend integration remain pending.

## Phase 12 review

Production deployment of [PR #6](https://github.com/Piyushsahu99/Abiliti360/pull/6) succeeded at [c562d53](https://github.com/Piyushsahu99/Abiliti360/commit/c562d53b92548b362502859dfd0376f4b0c776f8). The [logo release](https://github.com/Piyushsahu99/Abiliti360/pull/7) then deployed at [a320c60](https://github.com/Piyushsahu99/Abiliti360/commit/a320c6021ac1b16adff300b0058e126e47988880). The production SVG and ICO matched the new assets with and without version parameters. The seven external links under review still returned two 403s and five 503s from the test network. Verify provider access manually.

This branch adds [private accounts and a staff check](docs/PRIVATE_ACCOUNTS.md). The public demo works with no account settings. Initial keyboard focus now leaves the skip link first in the tab order. TypeScript, production build, 25 public route checks, 175 public axe scans, six offline crawler tests, five simulated account axe scans, eight disconnected route scans and CloudFormation lint passed locally. Simulated tests exercised signup, invalid and valid verification codes, password reset, profile persistence, sign-out, deletion and role denial.

**Isolated AWS test complete with gaps.** The approved test stack reached CREATE_COMPLETE. Two browser sessions saved different private profiles and retrieved their own records after reload. The staff endpoint returned 401 anonymously, 403 for a member, 200 for a moderator and 403 after removal during the same session. Self-deletion worked. Verification and reset emails arrived, but real code submission and automatic token refresh still need checks. See [test evidence](docs/PRIVATE_ACCOUNTS.md#isolated-aws-results). Production authentication remains disabled pending review. Shared data, real community operations, marketplace reservations and scheduled collection remain later phases.

## Earlier frontend audit

AWS Amplify Gen 3 served [bb4f33e](https://github.com/Piyushsahu99/Abiliti360/commit/bb4f33eeade05e26f5b581d4fce0338b1414ebfd) from `main` in `us-east-1`. The production alias routed all traffic to the successful build. Both favicon URLs served images. A fresh desktop browser reached the landing page and all 25 internal pages with no login, including direct visits and reloads.

| Scope | Current behavior |
| --- | --- |
| Source discovery | Search and filter public guides, colleges, career resources and travel links. Opportunity Hub combines a manual snapshot of 11 government pages, job feeds and directory entries. Imported job data covers Eyeway, Twilio and Razorpay. Provider availability and deadlines change. |
| Personal features | Dashboard, saved items, reminders, application stages, preferences and learning progress stay in the current browser profile. Clearing site data removes them. AbilitiAI ranks local examples and links to bilingual guides. |
| Fictional trials | Try help requests, equipment, event listings, venue access, mentor sessions and moderation. Anyone using this browser can access its local demo records. No public posting, payment, booking, real identity verification or authenticated admin access. |
| Accessibility Tools | Large-print messages, Hindi and English phrases and text reading with an installed local voice. |

## Release findings

The local build, browser tests across five widths and six crawler tests passed. The accessibility suite reported no selected-rule violations in 175 scans. Physical phones and screen readers still need testing. Initial focus goes to the main region and skips the header on the first Tab. A phone layout check using production files found no horizontal overflow on the 15 requested pages at three widths.

Eight external destinations needed review in the deployed revision. This branch removes the one repeatable 404 and identifies the alternative official fare table. Two 403s and five 503s need provider checks. See the [link audit](docs/RELEASE_CHECKS.md#link-audit).

## Competition readiness

[Amplify Your Ideas rules](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules) · Intended category **Social Good** (`#social-good`).

- Verified during this review — public app, public GitHub code, README, [MIT license](LICENSE) and [toolkit evidence](docs/AMPLIFY_SKILL_EVIDENCE.md). Keep the site public through evaluation. The competition scoring client was unavailable for independent testing.
- Confirm the free Amplify plan, original publication history, participant eligibility, Builder Center profile and one entry for the individual or team. Check that the submitted project uses only the intended category tag.
- Verify a public demo under three minutes on an allowed host. Mention the competition aloud, start the video description with `#AWSAmplifyCompetition` and use materials with permission.
- Verify a Builder Center article of at least 500 words with the problem, build, insight, community tip, lessons, what to change, costs, category and links to the live app, repository and video. No published video, article or submission was verified in this review.

## Additional follow-up

Start with resource reliability and accessibility. Recheck the seven uncertain links, record a last-checked date and fallback for each source, and test a scholarship search and save task with keyboard and screen reader users. Track task completion and points of confusion. Review privacy, consent, roles and spending before moving any local demo records into a shared backend.

## Visual identity

The original Abiliti360 mark combines a person, the letter A and an orbit. The [SVG](public/favicon.svg) supplies the site logo and modern browser icon. The ICO fallback includes 16, 32, 48, 64 and 128 pixel versions.

## Learning and support release

The new chat, academy, library and games work without sign-in. Article sources link to the official provider. No new AWS services or model access are required for this release. Check playback with the target browser and test audio with real screen readers and speech voices.


## Practice progress

Lesson completion is learner-controlled. Opening a YouTube player does not mark completion. Learners can listen to the written exercise instructions, stop audio with Escape and resume a quiz or unlocked Word Echo level from the dashboard. Progress defaults to this browser. Signed-in users can copy their own practice or start fresh on the dashboard. Account saves use revision checks and offer retry after failure. Stopping sync deletes account practice and restores the separate browser view. Video timestamps, typed Braille exercises and audio are excluded from the practice record.

## Gemini integration

Bedrock retries returned Operation not allowed. The alternate Gemini stack supports signed-in guide summaries using only catalogue text. The browser also supports optional on-device English summaries when its model is already available. Deployed Gemini Lambda smoke tests returned English and Hindi plans with HTTP 200 using synthetic member claims. API Gateway uses the production Cognito JWT authorizer. Verify the full browser flow separately with a member session.

## Avi conversations

The deployed Gemini Lambda answered a Braille question in English and a
contextual Hindi follow-up with synthetic member claims. A request without
consent returned 400. Local notice reading, in-browser English chat where
supported, explicit voice navigation and hands-free follow-ups are separate
from the opt-in cloud mode. Live signed-in browser and real microphone
verification remain separate from automated browser tests.


Location privacy note: hiding or leaving the page stops device sharing immediately; authenticated keepalive revocation is best effort. If networking or browser shutdown prevents confirmation, the latest point remains inaccessible after its two-minute expiry.
