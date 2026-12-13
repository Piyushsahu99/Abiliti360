# Abiliti360 feature walkthrough

## Equipment marketplace

Open /equipment or choose Assistive Equipment on the home page. Use fictional examples only.

1. In Kanpur choose Rental, Delivery and 5 km. Open the adjustable walker.
2. Set the duration to three days. The estimate is ₹135 excluding delivery.
3. Save the demo request. Simulate acceptance, delivery and return. Delete the record when finished.
4. Reset filters and search for a wheelchair to try a free loan. Change city to Lucknow to compare the sample catalogue.

The 10 records in src/equipment/catalog.ts use made-up providers and distances from each city centre. No GPS, real inventory, payment, contact details, address, delivery service or provider verification is involved. Availability is a sample earliest start, not a guarantee for the full period. The demo permits one active request per listing per browser. It stores the listing ID, date, duration, delivery choice and simulated progress in localStorage. Anyone using this browser profile could see these records. Use Cancel request or Delete record to remove them.

## Community demo

- Open /equipment and search for an item with no matches. Choose **Ask the community**. The app carries over only the selected city suggestion and equipment topic. Your search text stays out of the post.
- Write a fictional example. Leave city sharing unchecked for the general group, or choose Kanpur to see a sample equipment volunteer. Try **Simulate invite**, then **Hide city** to remove the invitation.
- Visit /community to ask a question, reply, mark an answer helpful or review open requests. Use Report to hide a post, Block to hide an author and Moderation to reverse either action.
- Open /volunteers to filter by city and topic. Create a sample profile, then return to Community to offer or withdraw help. No actual registration, notification or vetting occurs.
- Community changes use tab session storage. Anyone with access to the tab can view the demo. Use **Moderation → Reset community demo → Confirm reset** to clear changes. Avoid personal data, addresses or emergency needs. Contact checks are limited and cannot redact all identifying information.

## resource directory

Open /schemes for 13 guides. Search for UDID, ADIP, पेंशन or छात्रवृत्ति. Filter by topic or coverage. Open **Eligibility and steps** to see documents, actions, review dates and official sources. The directory includes national programmes, one UP pension guide and an IIT Kanpur tuition example.

- /scholarships compares three national programmes and one institute waiver. Choose a study level and optional annual income band. Filters only narrow results. They cannot decide eligibility or whether intake is open.
- /travel covers the railway concession card and RailMadad. Other transport modes and journey booking are outside this release.
- /rights explains complaint routes, CPGRAMS and legal aid. Always check jurisdiction before filing.

Search includes selected Hindi terms. Guidance is in English. No documents are uploaded. Income filters stay in component memory and are discarded on leaving the page. Applications happen on external official websites. See [source review notes](RESOURCE_REVIEW.md) before updating.

## colleges and employment

- Open /education to compare Dr. AITD, DSMNRU and IIT Kanpur. Filter by city, then expand **Admission, fees and access**. Check the relevant year, fee category and hostel arrangements directly before applying.
- Open /jobs. Use **Source type** to separate upcoming deadlines, advertised PwBD reservations, past deadlines and general career portals. Deadlines use Indian time. Check the official source for amendments, eligibility, closures and newer notices. Portals do not guarantee active openings.
- Try **Track application** using a fictional title such as “Design intern at ABC”. Set the stage and reload. Choose **My applications** to change or remove the record. Only a local entry is created. Multiple roles from one portal need distinct titles.
- Use **Preparation** for a resume checklist, practice question and interview accommodation request template.

No application or personal details are sent by the tracker. Stored titles are visible to others using the same browser profile. Do not enter contact details, documents or medical information. Remove records before leaving a shared device.

## learning and mentorship

Open /learning from the dashboard. Choose Data analyst, Web developer, Accessibility tester or Project coordinator. Pick a weekly pace and try the three-question skill check. An incorrect answer moves that topic earlier. The checklist records only the steps you mark complete. Project and interview practice follow the three subject topics. Time estimates cover the suggested practical work only.

Follow **Find a mentor** to /mentors, initially filtered by your chosen role. Pick a language and format, then request a fictional 30-minute slot in India time. Under **My sessions** you can cancel, simulate completion, select feedback or remove a finished record. This demo makes no calls, calendar bookings or external requests to mentors.

Courses open on provider websites. Review their current cost and accessibility before joining. A participation statement, a course certificate and an optional paid verified credential are different outcomes. No credential is awarded by Abiliti360.

## events and accessibility map

Open /events and choose **Equipment camp**. Save an event and try **Saved only**. Follow its venue link to the matching place on /map. Dates are fictional and use Indian time. There is no registration or actual equipment distribution.

On /map, choose Kanpur or Lucknow and filter by place type and access feature. Use the numbered buttons or the equivalent list. Distances on this sketch are fictional and measured from a demo central square. Never use the sketch for navigation. No location access is requested.

Choose **Review access** to record availability or barriers. Reviews and bookmarks stay in this browser profile and can be edited or removed. Anyone sharing that profile can see them. Sample community reports do not reflect verified conditions.

## AbilitiAI and the jobs index

Open /ai and try **Kanpur mein wheelchair aur scheme**, **Remote jobs** or **हिन्दी**. The assistant uses local keyword rules in English, Hindi and Hinglish. It may miss negations, unusual spelling or unrecognised cities. It does not store the query. Equipment, volunteer and event results remain fictional. Check scheme intake on official sites.

Open /jobs. Under **Source type** choose **Disability employment** for specialised portals and relevant notices, **PwBD reservation** for reviewed notices with an explicit reservation, or **Imported listings** to search across indexed sources. Try “Remote”, “Twilio”, “Razorpay” or “Eyeway”. General jobs do not imply a reserved position or a specific accommodation. Check the original notice before applying. Tracking a role saves it only on your browser.

### Refresh public listings

The committed snapshot works offline. For a new snapshot, install Python 3.10+ on PATH as python and run the following from the project root. The first command uses the network and respects the listing site's crawl delay. It can take a few minutes.

```sh
npm run refresh:jobs
python -B scripts/test_jobs.py
git diff -- src/opportunities/feed.json
npm run build
```

If your command is python3, run python3 scripts/jobs.py instead. Check the diff for unexpected removals, changed source terms and misleading titles. On a failed provider the refresh exits nonzero, keeps its previous snapshot and can still update successful providers. Check the per-card fetch dates. Rebuild after review. There is no background scheduler or automatic publication.

## Personal dashboard

Choose an optional nickname under Profile. Try Remote, Jobs and Scholarships. Save the profile and open Dashboard. Save a recommendation to see it in Saved Resources. Add a follow-up for today and visit Notifications. Mark it as read and reload to verify persistence.

Use a dated job for an application reminder. Select Shortlisted by me or Preparing, then set a reminder window that covers the deadline. Changing the application to Applied ends tracker-based reminders. An independently saved job still has its own reminder. Removing a saved item also removes its personal date. Event bookmarks are managed on Events and Camps.
