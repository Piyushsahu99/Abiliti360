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

The app has no configured Amplify application backend. The browser does not need AWS credentials. There is no production user directory, shared application database, hosted inference, scheduled crawler or real dispatch service. See [architecture](ARCHITECTURE.md) for future options.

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
