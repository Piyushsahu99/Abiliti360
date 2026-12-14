# Private accounts · Phase 12

**Review build, 14 December 2026.** The public app and unrestricted PR previews do not need AWS credentials. With no pool and client configured, `/account` and `/staff` explain that accounts are offline and show no credential fields. From Dashboard or My Profile, choose **Private account**. See the [mobile sign-in screenshot](account-mobile.png) from the isolated local test. The logo was released separately in PR #7.

## Data boundaries

- The site uses Amplify Gen 3 hosting. The account screen, dashboard, community and profile page load Amplify JS Auth on demand and connect to a separately managed Cognito user pool. Only the account service uses these AWS calls. The deployment pipeline only builds static files.
- Registration collects email, a password and agreement to store a private profile in the US. Cognito handles password storage and email codes. The consent attribute records the UI notice version at signup. It is a client assertion and cannot establish legal consent. Before broader use, review the notice, age policy, retention and data transfer requirements.
- After verification, users sign in via SRP. Cognito issues ten-minute access and ID tokens with a one-day refresh window. The SDK uses session storage for reloads within the tab. Sign out on a shared computer. Script access to session storage remains a risk. Keep third-party scripts off account pages.
- The owner can edit a display name and optional language, city, region, education and career interests, reading preference and reminder opt-in. The preference records intent only. Device accessibility controls still operate independently. No notifications are sent. Do not enter medical details, identity documents or exact addresses.
- Profile fields are untrusted. The UI limits their length and strips unknown properties. Cognito limits the custom string size. Users with API access can bypass UI checks. Never derive access rights from this data. There is no public profile lookup. Normal clients use access-token scoped GetUser, UpdateUserAttributes and DeleteUser for their own record.
- **Delete account** requires typing DELETE in the UI. This invokes Cognito self-deletion and removes the sign-in and private profile. It leaves browser demo data untouched. Require fresh authentication for sensitive actions before a wider release. Design a deletion process for future shared records before adding them.
- Signed-in visitors see a summary of the Cognito profile on `/dashboard` and `/profile`. Edit it on `/account`. Device filters and reminders stay in browser storage. Signing out restores the guest nickname.
- `/saved`, `/admin`, guest community examples and marketplace remain local demonstrations. Nothing uploads existing records or turns a local admin simulation into a real staff grant.

## Permissions

A verified user starts as a community member. The eight additional groups are Caregiver, Volunteer, Mentor, EquipmentProvider, NGORepresentative, Employer, Moderator and Administrator. Only an authorised AWS operator can assign groups. There is no role attribute in the web client's write list, no browser IAM credentials and no group assignment endpoint.

The first six groups reserve labels for later workflows. Only Moderator and Administrator can pass the staff check. API Gateway validates the token issuer, audience, expiry and Cognito self-service scope. The scope name contains “admin” but grants no staff role. The Lambda checks the token type, retrieves the current verified user, checks the subject and looks up current pool membership. Its only IAM action is listing groups for a user in this pool. The response confirms the caller's staff role. There are no moderation or data management operations yet. Authorise each future operation independently.

## Isolated AWS results

A trusted local production build at the browser origin `https://localhost` connected to real AWS services in us-east-1 on 14 December 2026. The browser served only the frontend assets locally. The stack owns 18 resources, including one user pool, one public client without a secret, eight groups, the HTTP API, its JWT authorizer, a Lambda function and a scoped execution role. The test configuration was kept out of public previews.

The first deployment rolled back completely because Cognito reserved the standard attribute `profile`. The schema had no `custom:profile` for the client to read. After checking that no pool remained, we changed the template and app to `custom:memberProfile` and rechecked the deployed schema, client read/write lists and token revocation. The corrected stack reached CREATE_COMPLETE. The regression suite now checks the attribute name in the template and SDK request.

| Test | Observed result |
| --- | --- |
| Two isolated Chromium sessions | Successful SRP sign-in, different private names and cities persisted after reload, no account tokens in local storage. Each returned its own record. This covers normal owner flows only. |
| Staff check | Anonymous 401, member 403, moderator 200, then 403 in the same session after the operator removed the moderator group. The JWT authorizer matched the pool issuer and client audience. |
| Account lifecycle | Successful sign-out with token revocation, subsequent sign-in and two self-deletions through the UI. |
| Email delivery | Cognito accepted signup and password-reset requests. Separate messages reached controlled test inbox aliases. The connector withheld the codes, so live confirmation and completing a password reset remain unverified. Both temporary email accounts were removed. |

Before enabling public accounts, use a trusted build and a disposable inbox to submit both codes directly in the app. Sign in with the new password. Keep the tab open through the ten-minute access-token lifetime, reload and check for a successful refresh. Test a screen reader on a physical device. Keep the existing test pool separate from production.

## Installation for another approved environment

1. Check existing pools, clients, groups, APIs, functions and CloudFormation stacks in us-east-1. Reuse compatible resources where available. Decide on a trusted site origin and a cleanup owner. Do not inject real account settings into the shared preview environment, which builds fork PRs.
2. Review [the CloudFormation template](../infrastructure/accounts.yaml). Validate with `cfn-lint -r us-east-1 -t infrastructure/accounts.yaml`. Only after approval, use CloudFormation **Create stack → With new resources → Upload a template file** in us-east-1. Choose a unique test stack name, set SiteOrigin to the single trusted HTTPS origin without a trailing slash and review IAM permissions and estimated costs before submitting. This template creates a Cognito Lite pool, public client, eight groups, one HTTP API with JWT authorizer, one Lambda, its role and invocation permission. It creates no database.
3. In a dedicated trusted build, set `VITE_COGNITO_POOL_ID` from PoolId, `VITE_COGNITO_CLIENT_ID` from ClientId and `VITE_STAFF_API` from StaffEndpoint. Use an ignored local environment file when appropriate. These values reach the browser. Never set secret keys, client secrets or tokens in Vite. Rebuild after changes. CORS limits browser origins and cannot secure a public app client against direct API use.
4. Test two separate inboxes and browser profiles. Verify email codes, invalid and expired codes, reset, token refresh, session revocation, deletion and cross-user isolation. Confirm an anonymous request fails, a member receives 403, an operator-assigned moderator succeeds, and removing the group blocks the next request. Test the public site while signed out. Review Cognito email quotas, abuse prevention, staff MFA, logging and alerting before allowing real users.
5. To disconnect, remove the three variables and rebuild. This does not remove AWS resources. Review retained identities with the owner. Stack deletion retains the user pool and can remove managed clients and groups. Plan recovery and obtain separate approval before any deletion.

## Cost and verification

The account budget read $0.00 month to date during review. This figure can lag usage and does not isolate stack charges. For a small test with four direct Cognito Lite users inside the eligible free allowance, 1,000 staff requests per month, and 128 MB Lambda executions averaging 500 ms, estimated monthly charges are about $0.001 for HTTP API and $0.00125 for Lambda before their free allowances. Allow **under $0.01 per month** for that example, excluding AWS hosting, outbound data, email upgrades, logging, taxes, other usage and abuse. This is an estimate, not a cap. See [Cognito](https://aws.amazon.com/cognito/pricing/), [API Gateway](https://aws.amazon.com/api-gateway/pricing/) and [Lambda](https://aws.amazon.com/lambda/pricing/).

Run `npm run build`, `npm test` and `npm run test:auth` on Node 24 with Chromium available. The account suite uses local SDK responses and a simulated Lambda client. It never creates AWS users. The test browser intercepts outbound requests. It checks user flows, access denial, malformed profiles, keyboard access, responsive layout and nine axe scans. Template linting and simulation cannot establish live IAM, JWT validation, email delivery or production privacy guarantees.
