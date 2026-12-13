# Phase 11 · Browser icon · 14 December 2026

Added branded SVG and ICO favicons and linked them in the document head. Vite publishes both files at the site root, including `/favicon.ico`, so browsers can load an icon instead of generating a missing-file request. This addresses the reported favicon 404 only; Amplify's historical error-rate metrics may continue to include older requests until their time window rolls forward.

`npm run build` passed. The local production preview returned HTTP 200 for both favicon URLs with the expected MIME types. Amplify deployment verification is pending after the change is merged.

# Phase 10 · Personal dashboard · 13 December 2026

Profile, Saved Resources and Notifications now use local browser storage. The dashboard replaces the fixed sample schedule with upcoming reminders and interest-based suggestions. Jobs and resource guides can be bookmarked directly. The same source URL is shared between the hub, dashboard and jobs directory.

The previous directory and crawler limitations still apply. Reminder times use India time and are evaluated in the app. There is no cross-device sync, email, push service, production authentication or AWS deployment.

Proposed next step is to review authentication, data privacy and AWS costs before provisioning any infrastructure. Manual screen reader and physical device testing remain pending.

Final production build and browser tests passed. All 25 routes were checked. The 175 automated axe scans across five widths found no violations of the selected rules. All six offline crawler tests passed.
