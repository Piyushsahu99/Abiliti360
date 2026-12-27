# Deploy and verify Abiliti360

[Public app](https://abiliti360.amplify.app/) · [Source on GitHub](https://github.com/Piyushsahu99/Abiliti360) · [Test report](RELEASE_CHECKS.md)

## Current architecture

The Amplify Gen 3 app `abiliti360` runs in `us-east-1`. AWS reported the following configuration on 14 December 2026 IST.

| Component | What it does |
| --- | --- |
| GitHub | A push to `main` triggers production. The preview environment tracks branches matching `*`, excluding `main`, with push and PR triggers. The environment also has a fork PR trigger. Review untrusted changes before authorizing any fork build. |
| Build | The repository root contains [amplify.jsonc](../amplify.jsonc). Amplify runs `npm ci`, then `npm run build` (TypeScript and Vite), and publishes `dist`. |
| Hosting | HTTPS serves the static React application. `spa_fallback` sends client routes to `/index.html`. Assets keep their own content types. No custom domain association or Amplify access rule was returned. |
| Data | Developers refresh public source snapshots with the Python scripts and review them in Git. The frontend reads bundled data. Browser storage holds preferences, saved items and simulations. |
| Observability | CloudWatch contains a build log group and a production access log group. Production samples 5% of access requests. S3 access-log delivery is disabled. |

The initial 14 December snapshot above had no configured Amplify application backend. Separate AWS stacks have since been deployed for Cognito authentication, moderated community, rentals, network, organizations, caregivers, platform services, opt-in Gemini and a scheduled trusted index; see [project status](../PROJECT_STATUS.md) for dated rollout evidence. The browser does not need AWS credentials. Courier dispatch, issuer onboarding and hosted Bedrock/AgentCore are not active. See [architecture](ARCHITECTURE.md) for design context.

## Deploy an update to this app

1. Use Node.js 24 and npm. From the repository root, run `npm ci`, `npm run build` and the [test commands](../README.md#build-and-test). Check the build creates `dist/index.html`, the files under `dist/assets`, and both favicons.
2. Push a feature branch and open a pull request targeting `main`. In the Amplify console, select **abiliti360 → Deployments → preview**. Match the commit and open the preview URL shown by Amplify. Preview builds consume the shared allowance.
3. Review the diff and test results with the maintainer. Merging updates `main` and triggers production. No separate upload or CLI deployment is needed.
4. In **Deployments → production**, match the merge commit and inspect **Build** and **Deploy**. Confirm the production URL routes to the successful deployment. Use a fresh profile for the checks below.
5. If the release fails, inspect that deployment's build log. Check the active production revision separately. To undo a bad release, review a revert PR against `main` and verify the resulting deployment.

For an independent deployment, use your own copy of the repository and an AWS account with the desired plan confirmed. In the Amplify Gen 3 console, connect GitHub, select the repository and `main`, choose a unique app name, and match that name in `amplify.jsonc`. Use the root, install command, build command and output directory above. Review the chosen plan and permissions before creating the app. Use the URL Amplify returns. The frontend requires no environment variables. [AWS deployment guide](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-your-app-app.html)

## Verify the release

Open the homepage without signing in. Visit [Jobs](https://abiliti360.amplify.app/jobs) and [Opportunity Hub](https://abiliti360.amplify.app/opportunities) directly and reload each. Check that the right heading appears and the styles and scripts load. Test [the ICO](https://abiliti360.amplify.app/favicon.ico) separately. Check the browser console and compare a phone layout with desktop.

An operator with an authenticated, current AWS CLI can inspect the same environment from this checkout. These are optional read commands. Replace `DEPLOYMENT_ID` with the relevant production ID.

```sh
aws amplifygen3 app list --region us-east-1
aws amplifygen3 app get --app abiliti360 --region us-east-1
aws amplifygen3 env get --app abiliti360 --env production --region us-east-1
aws amplifygen3 deployment list --app abiliti360 --env production --region us-east-1
aws amplifygen3 logs get --app abiliti360 --env production --log-type deployment --deployment-id DEPLOYMENT_ID --region us-east-1
```

## Evidence from 14 December 2026 IST

Production deployment `m8fbr7lyb4` completed at 01:00:37 IST for [bb4f33e](https://github.com/Piyushsahu99/Abiliti360/commit/bb4f33eeade05e26f5b581d4fce0338b1414ebfd). AWS reported **SUCCEEDED** for both build and deploy. The production alias routed 100% to that deployment. The [build excerpt](evidence/build.txt) omits private operational details. The [screenshots](RELEASE_CHECKS.md#screenshots) show the public site. The audit used read-only AWS API calls and the public browser.

Use [cost tracking](COST_TRACKING.md) for pricing assumptions. Sampled access logs cannot establish the cause of every past 4xx response.

### Optional AbilitiAI guide summaries

Run `python backend/check_bedrock.py` with current boto3 and AWS credentials.
This checks direct Nova Lite access in Oregon, Ohio and Virginia, stopping at the first successful short Converse response. A catalog entry alone is insufficient. If authorization fails across regions, check the caller's access and account eligibility with AWS Support. Keep the endpoint unset until a test passes.

Generate a **new** stack with Node 24. Keep the API, Cognito authorizer, Lambda and counters in us-east-1. Only the model client and its exact IAM resource use ModelRegion. Do not update a rental stack with this template.

```sh
node backend/rental-stack.mjs --assistant > /tmp/abiliti-assistant.json
aws cloudformation deploy --region us-east-1 --stack-name abiliti360-assistant \
  --template-file /tmp/abiliti-assistant.json --capabilities CAPABILITY_IAM \
  --parameter-overrides PoolId="${POOL_ID:?}" ClientId="${CLIENT_ID:?}" ModelRegion="${TESTED_REGION:?}"
```

Smoke test the stack's AssistantEndpoint with a member access token and a POST body of
`{"topics":["work"],"lang":"hi"}`. Require a useful answer and reject anonymous requests before setting VITE_ASSISTANT_API to this endpoint and rebuilding Amplify. Set VITE_ASSISTANT_API to an empty string and rebuild to disable the cloud button. The endpoint continues to exist until separately decommissioned.

Only predefined public guide content goes to Nova. The API receives up to three topic keys and a language, plus authorization. Daily UTC counters use Cognito subject and date with DynamoDB TTL. Failed model attempts count. The 10 per member and 100 global daily limits constrain model calls, not the full AWS bill. Rebuild the stack after changing guides.

### Gemini guide summaries

Use Node 24 and generate the separate Gemini stack with
`node backend/rental-stack.mjs --gemini > /tmp/gemini-guides.json`.
The production stack is `abiliti360-gemini-guides` in us-east-1. Keep PoolId
and ClientId aligned with the existing Cognito pool. Set GeminiParameter to
the **name** of a Standard SecureString encrypted with alias/aws/ssm in that
region. The default is /abiliti360/gemini/secure-key. An existing deployment
can select /abiliti360/gemini/api-key if it is a SecureString. Verify its type
using DescribeParameters before deploying. Never include the value in a build,
template, log, URL, or chat. The Lambda role reads only the selected parameter.

The Gemini variant uses generateContent for Gemini 3.1 Flash-Lite with a bounded
response. It shares the JWT authorizer, counters and curated text rules with
the Bedrock version. Use VITE_ASSISTANT_PROVIDER=Gemini for Gemini, or explicitly
set VITE_ASSISTANT_PROVIDER=Bedrock when restoring a Bedrock endpoint. Set
VITE_ASSISTANT_API only once English and Hindi smoke tests succeed. The live
app should keep local matches when the cloud provider is unavailable.

English users with an already available browser Prompt API can also opt into
on-device summaries. The app never initiates a model download. Test with
`python backend/test_assistant.py` and `npm run test:providers`. These tests use
simulated providers and never need production credentials.

The production origin with the production Cognito pool and client defaults to
the Gemini stack's public API Gateway endpoint. Previews and forks need an
explicit endpoint. Set VITE_ASSISTANT_API to the empty string to disable the
production default. Only the public URL is embedded in the client.

### Opt-in conversation on /chat

The Gemini endpoint supports two different requests. The summary button still
sends topic IDs and language only. Chat defaults to local guides. Members
must explicitly confirm they are 18+ and agree before sharing a question,
pasted text or speech transcript. This is self-attestation. The server requires
adultConsent and accepts up to two prior Gemini exchanges. It rejects
extra fields and common personal identifiers. Pattern checks cannot remove all
personal information. Never include real member data in deployment tests.

Chat turns use the same daily limits as summaries. The application stores
eight turns in page memory and no transcripts in its counters. Clear chat or
change modes to discard the history. This does not delete data already sent to
Google. Local notice highlights and profile matching do not require Gemini.
Browser speech recognition may use an online speech service.

Run npm run test:providers for simulated signed-in conversations and guest
gating, npm run test:voice for hands-free controls and route commands, and
npm run test:explore for keyboard, layout and accessibility regression tests.

