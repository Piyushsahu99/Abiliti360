# Abiliti360

**Find assistive equipment, disability support and career opportunities in India.** Abiliti360 brings public programme links, job notices and accessible learning resources into one searchable web app. The prototype also lets you try equipment requests, volunteer matching and organisation submissions with fictional data.

The browser tab uses an Abiliti360 heart-and-support icon (`public/favicon.svg` and `public/favicon.ico`).

Built for the AWS Amplify Your Ideas competition · Social Good (#social-good)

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

Dates use Indian Standard Time. The default reminder window is seven days. A personal follow-up does not change an official deadline. Reminders appear only in the app. There is no email, push delivery or background service.

Your nickname, interests, saved items and read status live in this browser profile. Other people using it can see them. Clearing site data removes them. No account sign-in or cross-device sync is available.

## Submit and review a sample opportunity

1. In [Organization Portal](http://localhost:5173/organizations), choose NGO or employer. Use fictional details, a link such as https://example.org/sprint and a future closing day.
2. Open [Administration](http://localhost:5173/admin). Inspect the details and choose **Reject** or complete the checklist and choose **Approve locally**.
3. In Opportunity Hub, set **Listing source** to **Local demo**. The default view excludes local submissions and fictional events.
4. Try **Unpublish** or **Remove submission**. Expired entries disappear after the closing day in India. The portal also lets you delete expired local records.

This is a single-browser demonstration. Anyone using the same browser profile can review entries. There is no authenticated administrator, public posting or shared database. Use fictional details and avoid uploading or entering sensitive information.

## How the data works

- **Government index** reads public links from the Department of Empowerment of Persons with Disabilities. Programme pages do not establish current eligibility or open intake.
- **Jobs index** reads public Eyeway notices and India-related roles from selected Greenhouse boards. Check dates, accommodations and reservations on the original source. General roles do not imply PwBD reservation.
- **Directory** contains selected courses, guides and provider links. Check the organiser before applying or travelling. The map, equipment inventory, local events and volunteers are fictional.
- **AbilitiAI** uses local Hindi, English and Hinglish keyword rules. It can miss context. It does not send queries to a hosted model.

### Refresh the snapshots

Install Python 3.10+ as `python` or run the scripts directly with `python3`. Each refresh is manual and requires internet access. The scripts use the Python standard library.

```sh
npm run refresh:programmes
npm run refresh:jobs
git diff -- src/hub/programmes.json src/opportunities/feed.json
```

Review the changes and [source notes](docs/RESOURCE_REVIEW.md) before rebuilding. Failed programme refreshes leave the previous file intact. A failed job source keeps its last snapshot while other sources can update. There is no scheduled refresh or automatic publication.

## Build and test

```sh
npm run build
npx playwright-core install chromium --only-shell
npm test
python -B scripts/test_jobs.py
python -B scripts/test_programmes.py
npm run preview
```

The build checks TypeScript and writes static assets to `dist`. Browser tests start a local server on port 4198. Set `CHROME_PATH` to an existing Chromium executable to skip the browser download. The Python tests use offline fixtures.

Accessibility settings include 200% text, high contrast, dark mode, spacious reading and reduced motion. Automated checks cover selected WCAG rules and keyboard flows. Manual assistive technology and real-device testing remain outstanding.

## Project documentation

The app uses React, TypeScript, React Router, Tailwind CSS and Vite. [Hosting configuration](amplify.jsonc) is prepared for review. This repository does not provision AWS services.

- [Project status](PROJECT_STATUS.md) · [Architecture](docs/ARCHITECTURE.md) · [Requirements](docs/PRODUCT.md)
- [Development log](DEVELOPMENT_LOG.md) · [Roadmap](docs/ROADMAP.md) · [AWS setup evidence](docs/toolkit.txt)
- [Report an issue](https://github.com/Piyushsahu99/Abiliti360/issues) without personal details or health records.

[MIT license](LICENSE) · External content remains subject to its providers’ terms.
