# Abiliti360 competition material

Draft for owner review · Social Good · #social-good

## Short pitch

A student who finds a wheelchair still needs to know whether the destination has a working lift. Abiliti360 connects equipment discovery, venue access notes and support resources in one keyboard-friendly workspace. The prototype keeps unverified reports visible, offers Hindi and English guide search and lets members share just one reminder with a caregiver.

## Recording plan · 2 minutes 35 seconds

| Time | Screen and narration |
|---|---|
| 0:00–0:18 | Show the landing page. “Imagine going to a workshop in an unfamiliar city. You need a mobility aid, a step-free entrance and a way to check the details before you go.” |
| 0:18–0:42 | Use keyboard navigation and enlarge text. Open Equipment, show Kanpur rental filters and explain that availability is fictional. |
| 0:42–1:12 | In Events choose Workshop and Lift in Kanpur. Save the coding lab. Open its venue, activate the numbered marker and read the caveat in the list. |
| 1:12–1:38 | Type छात्रवृत्ति into AbilitiAI. Show the matched term, review date and official source. Explain the local matching method. |
| 1:38–2:05 | Switch to a prerecorded local sandbox with fictional test members already signed in. Share one event and revoke it. Refresh the recipient view. Never show sign-in keys. |
| 2:05–2:24 | Show the static Amplify configuration and the test summary. State exactly which parts have been tested locally. Include the live URL only after owner approval and deployment. |
| 2:24–2:35 | End with the project's next validation question. “Can someone find and check a suitable venue without depending on the map?” |

Record with captions, a transcript, readable zoom and spoken descriptions of visual changes. Verify final runtime against current competition rules.

## Article draft

### A campus visit begins before the student reaches the gate

A student in Kanpur is deciding whether to attend a coding workshop. The workshop looks useful and the start time fits. There is still a practical question. Can the student get into the room? The host lists a lift, but there is no recent information about whether it works. A student who needs step-free access now has another task before even deciding whether to attend.

This is a fictional scenario from Abiliti360, an accessibility platform prototype for India. It illustrates why a single label such as “accessible” can leave a visitor with too little information. Someone planning a trip might have several questions about equipment, entrances, travel and support. Each answer has a source, a date and limits.

### Keeping a list beside the map

Our event finder starts with city, event type and a facility the host lists. A visitor can select Kanpur, workshops and lifts. The sample catalogue returns a keyboard-first coding lab. The listing names the venue, gives the time in India and explains that current lift service needs confirmation. Changing city with the same filters can return no results. The interface explains how to broaden the search.

The map view keeps those filters. A numbered marker moves keyboard focus to the corresponding venue in a list. That list contains the same information and can be used without interpreting positions on the diagram. We use fictional venues and illustrative positions so that nobody follows sample directions to a real location. The page does not request location access.

Separating the source of each claim makes uncertainty easier to see. One example shows a host listing a lift at a centre in Lucknow. A visitor reports an outage. We display both statements and leave the current status unknown. A real directory would also need staff to follow up on conflicting reports, record verification dates and remove stale claims.

### A search result that explains itself

The guide finder can start with a Hindi word such as छात्रवृत्ति. It matches terms against a reviewed catalogue and shows why a record appeared. A reader can follow the source link and check the current application instructions with the responsible authority. An unfamiliar term can produce an empty result. The app cannot determine eligibility or grant a scholarship.

This version runs keyword matching in the browser. That choice keeps the search text on the device and makes the results reproducible. The reading tool also works locally. Someone can open a small plain text file, enlarge the text and try an installed voice. If the device lacks a suitable voice, the text remains available for a screen reader.

### One event, one recipient, one day

A separate local experiment explores consent. A test member chooses a single fictional event and another member's ID. The recipient can see that reminder for a day unless the sender revokes it sooner. Revocation prevents the next read. It cannot erase something the recipient has already seen. Making that limit clear is part of the interaction.

The local service stores test records in SQLite. A separate organization account can propose a notice, and a moderator can approve, reject or withdraw it. Ordinary members cannot grant themselves moderator privileges. These workflows provide a way to test permissions before deciding how to operate an online service.

### What we can demonstrate today

React and TypeScript power the interface. The static build is prepared for AWS Amplify hosting with a fallback for direct links. The local account experiment stays outside that bundle. Browser tests exercise navigation, filters, reading preferences and shared reminders. Automated accessibility checks help catch mistakes such as a map button whose spoken name omits its visible number.

The next test requires people. We want to observe whether someone using a keyboard or screen reader can find a venue, identify uncertainty and decide what to check next. We will measure the task and ask where the interface got in the way. Those answers will guide the next revision.

## Submission gate

- Verify current official competition dates, eligibility, category, attribution, required AWS usage and any single-entry rule. The existing repository checklist is provisional.
- Verify the public MIT source link points to the approved revision. Review third-party rights and redact personal identifiers in recordings.
- Confirm the required article length and video runtime. Review the existing Toolkit evidence in docs/toolkit.txt and add actual deployment evidence only after a successful release.
- Test judge access signed out. Obtain approval for final copy, recording, publication and submission. No submission has been sent.
