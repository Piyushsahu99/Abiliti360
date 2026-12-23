# Public release checks · 14 December 2026 IST

**Tested deployment** [abiliti360.amplify.app](https://abiliti360.amplify.app/) at [bb4f33e](https://github.com/Piyushsahu99/Abiliti360/commit/bb4f33eeade05e26f5b581d4fce0338b1414ebfd). See the [AWS record](AWS_DEPLOYMENT.md) and [build output](evidence/build.txt). Results below distinguish the deployed site from the proposed change.

## Results in fresh Chrome

The landing page and dashboard opened without sign-in. We expanded all navigation groups, opened all 25 internal URLs directly and reloaded each. All 25 restored the correct page heading. This includes two planned pages and two public demo administration screens. There was no credential prompt. We could not test the competition's private scoring client.

| Page | Interaction observed on production | Meaning |
| --- | --- | --- |
| Landing and Dashboard | Get started and keyboard activation opened the dashboard. A fresh session showed zero saved items and zero unread reminders. | Public navigation and browser preferences |
| Community | Open requests filtered four posts down to two. | Fictional profiles and requests. Posts stay in the current browser. |
| Assistive Equipment | Searching for wheelchair in Kanpur found two results and opened the folding wheelchair request dialog. | Demo inventory. No lender contact, payment or delivery. |
| Government Schemes | Pension narrowed 13 guides to one. A saved UP pension guide survived reload, appeared in Saved Resources and was removed. | Guide with source links and a local bookmark |
| Scholarships | Diploma or degree returned three guides. Above ₹8 lakh left one IIT Kanpur entry. | Discovery filters. The provider decides eligibility. |
| Colleges and Education | Lucknow narrowed three institutions to DSMNRU. | Curated directory. Confirm fees, housing and access with the institution. |
| Jobs and Internships | Internships returned the AICTE portal. | Public links and dated snapshots. The tracker stores notes locally. |
| Learning Roadmap | The Data analyst skill check opened with three questions. | Local practice and progress |
| Mentorship | Hindi plus Text chat returned three mentors. | Fictional mentors and simulated sessions |
| Accessible Travel | RailMadad narrowed two guides to one. | Guidance and external services. No tickets or assistance are booked. |
| Events and Camps | Hackathon returned one sample event. | Fictional listings, dates and venues |
| Opportunity Hub | 64 default results, 11 government entries, one after adding Scholarships. | Bundled snapshots and curated links. Counts change with expiry and refresh. |
| AbilitiAI | The Hinglish wheelchair and scheme example returned Kanpur equipment and a scheme link. | Local rules use keywords. Equipment results are samples. |
| Accessibility Settings | Selected high contrast, 125%, 150%, 200% and reduced motion. High contrast, 200% and reduced motion survived reload. Reset restored defaults. | Browser preferences |

The browser console showed extension metadata errors from a Chrome extension. No application-origin error or warning appeared in the inspected logs. Both favicon URLs returned HTTP 200 with image content types. At the time of inspection the access log sample contained four 200s and eight 304s, including a cached favicon response. Sampling cannot identify the original failed request.

## Keyboard, accessibility and mobile

- **Keyboard.** Tab reached Explore dashboard from the initially focused main region. Shift+Tab reached the header. Enter opened accessibility settings, Tab moved into the controls, and Escape restored focus. The skip link moved focus to main. The first forward Tab bypasses header controls because main gets focus on load. Review that ordering with keyboard and screen reader users.
- **Production files at phone widths.** In the separate test runner Chromium could not validate the network proxy certificate. A TLS-validating curl client fetched the public HTML and assets. Playwright served those unmodified responses to a fresh touch-enabled Chromium context, reusing each response by URL. HTML, CSS, JS and the illustration matched the local production build byte for byte. At 320, 390 and 768 CSS pixels all 15 requested pages rendered without document-level horizontal overflow. Mobile navigation reached the marketplace, search worked and reload restored the page. This covers layout and interaction, with native device testing still open.
- **Local checks.** The existing suite exercised 25 routes plus missing-page handling, browser-only submissions, simulated equipment and mentor workflows, tracking, expiry and reminders. Across 1440, 920, 768, 390 and 320 px, 175 axe scans reported zero violations for the selected WCAG tags. Six offline Python crawler tests passed. A separate pass checked the landing page and 25 internal pages in a 390 px touch context.
- **Preferences.** A local check measured 16, 20, 24 and 32 px for the four text settings. The home card transition changed from 0.2 s to 0 s with the system reduced-motion preference and with the app override. A second browser context started with defaults.
- **Limits.** Test with NVDA, TalkBack or VoiceOver and real phones before claiming broader accessibility. Automated scans cannot certify WCAG conformance. No real applications or volunteer messages were sent.

## Link audit

A local crawl checked 65 distinct internal link targets, including fragment and query variants, against the route list and page anchors. No unresolved internal target was found. All 26 page URLs returned 200 locally on direct load and refresh.

We requested 100 unique HTTPS destinations found in the deployed revision's source, excluding the example form placeholder. Following redirects and retrying incomplete requests, **92 completed with HTTP 200**. The eight exceptions below are results from the audit network. A 200 does not prove that intake is open. A 403 or 503 can be temporary or specific to the requesting client.

| Observed response | Affected links | Follow-up |
| --- | --- | --- |
| 404 twice | [Railway Board concession PDF](https://nfr.indianrailways.gov.in/railwayboard/uploads/directorate/traffic_comm/Comm_Cir_2025/ANNEXURE-1-01_06_2025.pdf) | The proposed revision drops this URL and directs readers to [South Central Railway, section 6](https://scr.indianrailways.gov.in/ministry/our-division/preview/1655). The page returned 200 and contains the indicative fare table. |
| 403 | [NCPEDP](https://ncpedp.org/), [OpenLearn](https://www.open.edu/openlearn/) | Check access in an ordinary user browser before relying on either in a demo. |
| 503 | [ALIMCO guide](https://alimco.in/WriteReadData/CMS/Awareness.pdf), [EPIL apprentice notice](https://epi.gov.in/admin/image/1796705042_07122026_GRADUATE_APPRENTICE_ADVT_DT_07.12.2026.pdf), [UP employment portal](https://rojgaarsangam.up.gov.in/), [UP fair calendar](https://rojgaarsangam.up.gov.in/RojgaarMela), [UP pension portal](https://sspy-up.gov.in/) | Recheck provider availability and identify official fallback pages. |

**Proposed change.** The local travel guide passed a focused check at 320, 390 and 1440 px. Its disclosure opens, the link points to the official guide and the old PDF is absent. The live audit counts above describe the existing deployment.

## Screenshots

[Production landing page](evidence/abiliti360-live.jpg) · [Dashboard](evidence/abiliti360-dashboard.jpg) · [High contrast at 200%](evidence/abiliti360-contrast.jpg) · [Mobile landing page](evidence/mobile-home.jpg) · [Mobile equipment search](evidence/mobile-equipment.jpg)

![Abiliti360 landing page in a fresh desktop Chrome session](evidence/abiliti360-live.jpg)

The first three images come from the public site in desktop Chrome. The two mobile images use the production responses in 390 px Chromium emulation.

### Avi voice readiness

On /chat or /ai, open Check mic & speaker on a device with browser speech
recognition. Start the check, say Hello (नमस्ते in Hindi), and confirm only if
you hear Avi's sample. The browser may process speech online. Abiliti360
does not send this check to Gemini, add a turn or execute navigation commands.
Closing the check during capture, Escape and switching tabs stop the test.

For a physical end-to-end run, use a consenting adult test member. Opt in
to Gemini, ask a non-personal question by voice, hear the response and ask a
follow-up. Check that Escape during a delayed response prevents automatic
playback. The automated tests use simulated Cognito and speech events and
replay two public Braille answers captured from the deployed Lambda. They
do not certify an actual device microphone, speaker or live Cognito login.
