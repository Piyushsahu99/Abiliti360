# Staff operations and member verification

## Access
- [Administration](https://abiliti360.amplify.app/admin) reviews organizations, opportunities and reports. Its counts are from the organization service, not a count of users, disabled people or completed identity checks.
- [Staff access](https://abiliti360.amplify.app/staff) checks an authenticated, email-verified account against the current Cognito group membership using the staff API. Sign in by the original account method at /account first (Google or email).
- Only assigned Moderator and Administrator groups can access staff operations. Use the minimum role needed; never grant a role from an editable profile, an email address alone or a client token claim. An AWS operator must confirm the intended existing account and its current groups in the production user pool before changing memberships.
- Refresh staff access after a role change. The candidate clears old private queues on refresh, errors or member session change; the backend independently checks authorization on each privileged action. No new IAM grants or administrative account were created.

## Member review
1. The member verifies email and signs in, then opens /account or /profile and selects the in-person review flow.
2. With the trained reviewer present, the member consents and creates a 10-minute code. Staff independently inspect the original current credential and holder's identity, checking issuer validity through an official channel. No images, government ID numbers, face matching or document upload.
3. The staff member goes to /staff, confirms current authorization, enters the code and validity date, and confirms the completed check. The backend rejects self-approval, expired/reused codes, invalid dates and unauthorized actors. The member refreshes status; the status may be removed by that member.
4. Verified email, an in-person disability credential review, and approved DigiLocker identity verification are distinct. None alone establishes government benefits eligibility. Public resources never require a disability credential.
5. If the issuer cannot be checked or the member does not consent, do not approve. DigiLocker issuer onboarding is a separate external approval and is not active by this change.

## Release check
Run npm run build, npm run test:auth, npm run test:portal and node backend/test_identity.cjs. The candidate adds simulations for server role loss, temporary service failure and hidden queues. These are not real account or document checks. Before release verify a dedicated consenting test member and authorized moderator, negative role checks and actual deployment. Do not approve real credentials as a test, publish test submissions or expose personal account identifiers.

No AWS backend configuration or user record was modified in this candidate. AWS reauthentication is required for fresh production role inventory and actual account validation.

