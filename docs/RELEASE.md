# Release review · 13 December 2026

## Static candidate

Node 24, npm ci, npm run build. Run npm test, npm run test:service and npm run test:sandbox with Chromium. Keep the local lab stopped while running its tests. Save the tested commit and build output separately. No credentials, database files, member keys or private reports belong in dist.

Amplify Gen 3 configuration uses the static dist directory and /index.html for SPA deep links. No backend is deployed. After approval, verify the AWS account, current Basic plan limits, region, billing alert and target domain before connecting an approved commit. Check the public URL in a signed-out browser. Refresh /events, /map, /ai and /tools directly. Verify script MIME types, SVG loading, 404 UI and absence of account API traffic. Keep the previous release artifact and URL until checks pass. Roll back to the last known working release on failed checks. For a first deployment, disable public traffic on failure.

## Budget scenario

No AWS resources were created for this review. Local prototype cloud cost is $0. A static candidate could also cost $0 if eligible and within the current Amplify Basic plan allowance. This is conditional, not a quote. Confirm [current pricing](https://aws.amazon.com/amplify/pricing/) and plan limits first.

For planning, 1,000 uncached visits at 0.45 MB each imply roughly 0.45 GB outbound per month. Ten builds at three minutes each imply 30 build minutes. Two retained bundles at that size take under 1 MB before platform overhead. Recalculate with measured traffic, storage and build durations. This scope assumes zero hosted identities, database queries, inference tokens, paid domains or outbound messages. Obtain a separate quote and approval for any live backend. Record any credits and charges by date and service.

## Manual acceptance and monitoring

- With keyboard only, follow a landing shortcut at narrow width, use Skip, change settings, save a filtered event, focus its marker and return via the list. Check visible focus and dialog restoration.
- With NVDA/Firefox, TalkBack/Chrome and VoiceOver/Safari, verify headings, selected filters, result announcements, numbered venues, English and Hindi speech, errors and consent text. Record browser, version, task result and severity. Test zoom, high contrast, reduced motion, orientation and blocked storage.
- Invite consenting testers after approval. Record anonymous task completion and time to a relevant result. Never collect medical details. Include someone who navigates without the diagram.
- Recheck official links and review dates before publishing. All synthetic providers, sessions and venues must remain labelled. Confirm no third-party requests on page load.
- After launch, review failed deep links, errors and spend on launch day and after 24 hours. Use aggregate service metrics only. Escalate privacy or access errors immediately. No tracking or monitoring infrastructure was configured.
