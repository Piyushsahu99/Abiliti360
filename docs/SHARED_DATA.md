# Phase 13 · Shared data proposal

This branch generates a separate CloudFormation stack for an AppSync GraphQL API backed by one DynamoDB on-demand table. Nothing here deploys during an Amplify build. Keep Gen 3 hosting independent from database changes. The proposed stack consumes Cognito identifiers as parameters, with one region and an exact client match. No API keys or public mutation routes.

## Reproduce locally with Node 24

```sh
node backend/test.mjs
node backend/stack.mjs > /tmp/abiliti360-data.json
cfn-lint -r us-east-1 -t /tmp/abiliti360-data.json
```

The [registry](../backend/models.mjs) defines 23 input models. Each operation uses the same [resolver](../backend/resolver.js). The primary key is a generated timestamp and UUID plus kind. ByOwner groups records by Cognito subject and kind. ByState indexes only pending or published records by state and kind. Both indexes paginate newest first with opaque AppSync tokens and a limit of 50. Reads through these indexes can lag writes.

| Policy | Behavior |
| --- | --- |
| Private | Only the owner can list and remove their own entries. Profiles, saves, responses and requests never get a public index key. |
| Review | Posts, comments, help requests, listings and mentors enter a staff queue. A conditional decision publishes or rejects a pending entry once. |
| Queue | Opportunity submissions and reports stay out of shared results even after review. Publish a separate validated directory entry. |
| Staff | Moderator or Administrator can add curated directory records. Shared reads require authentication. |
| System | Notification and crawler models reserve inputs only. No browser writer or reader is enabled. |

The GraphQL response omits the internal owner key. The browser cannot choose the owner. Staff checks use token groups that can remain valid until expiry. Recheck live membership for privileged writes before production use. Avoid personal addresses and medical details. Add content screening and review any shared text before release.

## Migration and acceptance

1. Deploy only to an approved isolated environment after reviewing the changes and costs. Before creating anything, check for an existing API and table again.
2. Test direct calls as two owners, a moderator and a signed-out visitor. Verify pagination, denied cross-user deletion, queue isolation, group removal and eventual consistency. Keep the bundled public directories accessible without sign-in.
3. Wire one feature at a time starting with saved resources. Offer explicit import of selected public resource IDs with deduplication and an import receipt. Keep local preferences. Never import fictional posts, demo reservations or simulated staff decisions.
4. Keep Cognito as the current profile source until a single-record migration and deletion workflow exists. Before enabling real accounts with shared records, implement deletion across both stores. This draft creates records and supports conditional decisions and owner deletion. It does not enforce relationship integrity, uniqueness, booking locks, calendar correctness or notification delivery.

## Example monthly operating cost

For 10,000 GraphQL operations with no subscriptions, AppSync at $4 per million is $0.04. Illustrative DynamoDB rates of $0.625 per million write units and $0.125 per million read units give $0.005 for 6,000 writes including index writes and 10,000 reads. Combined example is $0.045 before free allowances, storage, transfer, backup, monitoring, tax and existing hosting or identity charges. Reprice for actual region and usage before deployment. This estimate is not observed spending or a cap.

[AWS AppSync pricing](https://aws.amazon.com/appsync/pricing/) · [DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/on-demand/)
