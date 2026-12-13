# Abiliti360 delivery tracker

Updated 13 December 2026. The integration branch includes main and the six prototype phases. The release owner reviews changes in the integration PR. Earlier milestones describe local prototypes. A test result is evidence only for the flow tested.

| Priority | Phase | Result or task | Owner and acceptance |
|---|---|---|---|
| P0 | Integration | README conflict reconciled. Prior review issues addressed. | Maintainer reviews branch and decides whether to retire PR #1. No history rewrite. |
| P0 | 7 | Sample events, workshops and camps, map and list | Engineering. Filters agree between views, numbered marker focuses its venue and no match has recovery. |
| P0 | 8–9 | Local accounts and persistent sharing sandbox | Engineering. Member cannot elevate privileges. Shares require consent, expire, can be revoked and are removed on deletion. |
| P1 | 10 | AbilitiAI reviewed-guide retrieval | Content lead. Review Hindi terms, source dates and false matches. Defer generative output until evaluation, privacy and cost review. |
| P1 | 11 | Caregiver reminders and organization notices | Operations. Verify one-event access and approval workflow in separate sessions. Real partner verification remains open. |
| P1 | 12 | Hindi search, reader and local speech | Accessibility lead. Validate pronunciation and keyboard use on real devices. Full UI translation and PDF support are outside this build. |
| P0 | 13 | Moderator queue and decision log | Reviewer. Approve, reject or withdraw only permitted notices. Community demo reports remain browser-local. |
| P0 | 14 | Release validation | Engineering runs automated checks. Accessibility lead records real-user and screen-reader results before sign-off. |
| Approval | 15 | Public release and competition entry | Project owner confirms eligibility, budget, final wording, privacy and launch. Publish only the approved static build. |

## Next review

1. Resolve any regression first. Retain a reproducible test for each fix. Require a green build and review notes on each PR.
2. Run the manual checklist in RELEASE.md and record findings without collecting diagnoses. An inaccessible critical task blocks release.
3. Review resource links, competition rules and funding. Do not infer eligibility from the repo's older checklist.
4. Keep a weekly record of accepted changes, unresolved tasks, evidence and next decision in PROJECT_STATUS.md. This is a manual process. No scheduled jobs are enabled.
