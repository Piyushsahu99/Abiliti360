# AWS Agent Toolkit and Amplify skill evidence

The original build used the AWS Agent Toolkit marketplace in a separate Codex workspace. AWS Core **1.4.0** supplied the **aws-amplify** skill. This records the installation in that build environment. Contributors can run the app without installing the toolkit.

## Installation record

The [original installation output](toolkit.txt) and [development log](../DEVELOPMENT_LOG.md) were committed with the first frontend in [23acf8e](https://github.com/Piyushsahu99/Abiliti360/commit/23acf8e54a361fb378a22abedb133d06b257c8e1). The commands used in that workspace were

```sh
codex plugin marketplace add aws/agent-toolkit-for-aws
codex plugin add aws-core@agent-toolkit-for-aws
```

On 14 December 2026 we inspected the installation again. The plugin configuration had `enabled = true`. The local [marketplace revision](https://github.com/aws/agent-toolkit-for-aws/tree/430c98f8cf963c40da416409dae792117302b9df) and SHA-256 of `skills/aws-amplify/SKILL.md` matched the original record.

| Check | Recorded and rechecked value |
| --- | --- |
| Marketplace Git revision | `430c98f8cf963c40da416409dae792117302b9df` |
| Skill file SHA-256 | `38837c007b7da897c8f87b6e5fddc9a0ae2149aeace2c375c3843be6e60ed1cd` |

## What changed because of the skill

The initial implementation read the installed instructions from disk. The installation log contains the relevant excerpts. The project used that guidance in [amplify.jsonc](../amplify.jsonc). The [brand correction](https://github.com/Piyushsahu99/Abiliti360/commit/f0ccb21) set the current app name.

| Reference in the installed skill | Decision and observable result |
| --- | --- |
| `SKILL.md` and `references/core-app.md` | Use Amplify Gen 3 for the Vite app. Configure `npm ci`, `npm run build` and `dist`. AWS GetApp reported these settings. The [production log](evidence/build.txt) records the generated bundles. |
| `references/core-routes.md` | React Router needs the HTML entry point on direct visits. Set top-level `spa_fallback` to `/index.html`. Avoid a catch-all rewrite that would also return HTML for scripts. All 25 workspace routes opened directly and survived reload. CSS and JavaScript were served with the expected content types. |
| `references/core-git.md` and `references/core-env.md` | During the audit, compare branch patterns and deployment triggers to the actual environments. Production tracks pushes to `main`. Preview tracks other branches. |
| `references/logs.md` | Check the production deployment's own build stream separately from sampled access logs. The deployment record and build output agree on the reviewed version. |

The skill guided configuration and verification. GitHub supplied the source and Amplify built and published it. The initial installation record alone cannot establish deployment or an AWS plan. See [deployment evidence](AWS_DEPLOYMENT.md) and [cost tracking](COST_TRACKING.md).

[AWS guidance for coding agents](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html) · [Agent Toolkit quick start](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/quick-start.html)
