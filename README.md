# Abiliti360
An accessibility platform for all.

**Empowering every ability.** A local accessibility platform prototype for the AWS Amplify Your Ideas competition, Social Good (#social-good).

## Preview on Windows, macOS or Linux

Install Git and Node.js 24 with npm. Open a terminal in an empty parent folder.

```sh
git clone --branch integration/accessible-services https://github.com/Piyushsahu99/Abiliti360.git Abiliti360
cd Abiliti360
npm ci
npm run dev
```

Open the Local address printed by Vite, usually http://localhost:5173. Stop with Ctrl+C. No AWS account, keys or environment file needed.

Try **Get started**, expand **Support and mobility** and visit **Assistive Equipment**. Open **Accessibility settings**, change theme and text size and reload. Choose **Reset preferences** to restore defaults. All dashboard data is fictional. No requests, applications, AI responses or bookings are processed.

## Build and check

```sh
npm run build
npx playwright-core install chromium --only-shell
npm test
npm run test:service
npm run test:sandbox
npm run preview
```

The build type-checks TypeScript and writes dist. Tests start their own local preview on port 4198. Set CHROME_PATH to an existing Chromium executable to skip the browser download. Automated checks cover selected WCAG rules and interactions. Manual screen reader and user testing remain necessary.

## Project guide

- [Requirements](docs/PRODUCT.md), [architecture](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md)
- [Development log](DEVELOPMENT_LOG.md), [current status](PROJECT_STATUS.md), [Toolkit evidence](docs/toolkit.txt)
- src/main.tsx contains the landing page, dashboard, navigation and page shell. src/Dialog.tsx supplies the shared dialog. src/settings.tsx owns preference persistence. src/modules.ts supplies route data. public/park.svg is the original hero illustration.
- amplify.jsonc proposes static hosting only. Nothing is deployed. Keep credentials out of source and browser variables.

For feedback use [GitHub issues](https://github.com/Piyushsahu99/Abiliti360/issues). Please omit personal details and private health information. Contributions should include keyboard checks, test results and a clear description of changes.

[MIT license](LICENSE)

## Try the Phase 2 marketplace

Open /equipment or choose Assistive Equipment on the home page. Use fictional examples only.

1. In Kanpur choose Rental, Delivery and 5 km. Open the adjustable walker.
2. Set the duration to three days. The estimate is ₹135 excluding delivery.
3. Save the demo request. Simulate acceptance, delivery and return. Delete the record when finished.
4. Reset filters and search for a wheelchair to try a free loan. Change city to Lucknow to compare the sample catalogue.

The 10 records in src/equipment/catalog.ts use made-up providers and distances from each city centre. No GPS, real inventory, payment, contact details, address, delivery service or provider verification is involved. Availability is a sample earliest start, not a guarantee for the full period. The demo permits one active request per listing per browser. It stores the listing ID, date, duration, delivery choice and simulated progress in localStorage. Anyone using this browser profile could see these records. Use Cancel request or Delete record to remove them.

## Try the Phase 3 community demo

- Open /equipment and search for an item with no matches. Choose **Ask the community**. The app carries over only the selected city suggestion and equipment topic. Your search text stays out of the post.
- Write a fictional example. Leave city sharing unchecked for the general group, or choose Kanpur to see a sample equipment volunteer. Try **Simulate invite**, then **Hide city** to remove the invitation.
- Visit /community to ask a question, reply, mark an answer helpful or review open requests. Use Report to hide a post, Block to hide an author and Moderation to reverse either action.
- Open /volunteers to filter by city and topic. Create a sample profile, then return to Community to offer or withdraw help. No actual registration, notification or vetting occurs.
- Community changes use tab session storage. Anyone with access to the tab can view the demo. Use **Moderation → Reset community demo → Confirm reset** to clear changes. Avoid personal data, addresses or emergency needs. Contact checks are limited and cannot redact all identifying information.

## Phase 4 resource directory

Open /schemes for 13 guides. Search for UDID, ADIP, पेंशन or छात्रवृत्ति. Filter by topic or coverage. Open **Eligibility and steps** to see documents, actions, review dates and official sources. The directory includes national programmes, one UP pension guide and an IIT Kanpur tuition example.

- /scholarships compares three national programmes and one institute waiver. Choose a study level and optional annual income band. Filters only narrow results. They cannot decide eligibility or whether intake is open.
- /travel covers the railway concession card and RailMadad. Other transport modes and journey booking are outside this release.
- /rights explains complaint routes, CPGRAMS and legal aid. Always check jurisdiction before filing.

Search includes selected Hindi terms. Guidance is in English. No documents are uploaded. Income filters stay in component memory and are discarded on leaving the page. Applications happen on external official websites. See [source review notes](docs/RESOURCE_REVIEW.md) before updating.

## Phase 5 colleges and employment

- Open /education to compare Dr. AITD, DSMNRU and IIT Kanpur. Filter by city, then expand **Admission, fees and access**. Check the relevant year, fee category and hostel arrangements directly before applying.
- Open /jobs. Use **Source type** to separate upcoming deadlines, advertised PwBD reservations, past deadlines and general career portals. Deadlines use Indian time. Check the official source for amendments, eligibility, closures and newer notices. Portals do not guarantee active openings.
- Try **Track application** using a fictional title such as “Design intern at ABC”. Set the stage and reload. Choose **My applications** to change or remove the record. Only a local entry is created. Multiple roles from one portal need distinct titles.
- Use **Preparation** for a resume checklist, practice question and interview accommodation request template.

No application or personal details are sent by the tracker. Stored titles are visible to others using the same browser profile. Do not enter contact details, documents or medical information. Remove records before leaving a shared device.

## Phase 6 learning and mentorship

Open /learning from the dashboard. Choose Data analyst, Web developer, Accessibility tester or Project coordinator. Pick a weekly pace and try the three-question skill check. An incorrect answer moves that topic earlier. The checklist records only the steps you mark complete. Project and interview practice follow the three subject topics. Time estimates cover the suggested practical work only.

Follow **Find a mentor** to /mentors, initially filtered by your chosen role. Pick a language and format, then request a fictional 30-minute slot in India time. Under **My sessions** you can cancel, simulate completion, select feedback or remove a finished record. This demo makes no calls, calendar bookings or external requests to mentors.

Courses open on provider websites. Review their current cost and accessibility before joining. A participation statement, a course certificate and an optional paid verified credential are different outcomes. No credential is awarded by Abiliti360.

## Explore the integration build

Read the [delivery tracker](docs/TRACKER.md), [release checklist](docs/RELEASE.md) and [competition draft](docs/COMPETITION.md).

- At /events choose Kanpur, Workshop and Lift. Save the coding lab. Open the venue, then select the numbered marker using Enter. Compare the host listing with the community report. The diagram is fictional and unsuitable for navigation.
- /saved lists events and bookmarked guides. /notifications lists upcoming saved events in India time while the page is open. No alerts are sent. Bookmarks use localStorage on the device, independent of test accounts.
- At /ai search for wheelchair or छात्रवृत्ति. The local finder explains keyword matches and links to reviewed records. Hindi instructions are optional. No language model, translation service or medical recommendations are involved.
- /tools opens UTF-8 text up to 32 KiB. Try large print or read aloud using an installed local voice. No documents are uploaded. Avoid private content on shared computers.

## Optional account lab (Node 24)

After building, run `npm run sandbox` and visit http://127.0.0.1:4200/profile. Keep the service on loopback. Use only fictional data. The ordinary preview and static build have no sign-in service.

1. In two separate browser profiles, create two test accounts. Keep each private key safe. Keys display only once and cannot be recovered. Share only the recipient's public member ID.
2. Under Caregiver Support, choose an event and consent to sharing for 24 hours. Refresh in the second profile. Revoke and refresh again. Deleting a member in Profile removes associated sessions and grants. It does not delete browser bookmarks.
3. For a separate organization and reviewer, run `node server/local.mjs organization` and `node server/local.mjs admin` in private terminals. Each command issues a new test key. Use separate browser profiles. Never commit keys or paste them into issues.
4. Submit an event notice in Organization Portal. Approve it in Administration and refresh a member's profile. Withdraw the notice and confirm removal. The public example catalogue itself stays unchanged.
5. Stop the sandbox before running `npm run test:sandbox`. Tests create an isolated temporary database. The regular lab stores its own data in .sandbox/demo.sqlite. To reset all local test accounts, stop the service and remove only that disposable database. Do not expose this development server to a network.
