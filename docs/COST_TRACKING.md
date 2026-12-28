# Abiliti360 running costs

Snapshot taken on 14 December 2026 IST. Currency is USD. The production frontend is a static Amplify Gen 3 app. The data import scripts run manually outside AWS.

## Observed spending

AWS Budgets returned **$0.00 month to date** for the account-wide monthly cost budget and **$0.00** for a second monthly view that excludes credit entries. These readings cover the account and can lag usage. They do not establish an itemised December bill for Abiliti360. The Free Tier usage response contained no service rows. The absence of rows cannot confirm a plan or exact spending.

Promotional credits are a payment offset. Their balance is kept out of the public repository. The estimate below assumes no credit offset.

### 28 December 2026 update

The three existing account-wide monthly cost budgets returned actual spend of $0.00, $0.006 and $0.00 USD respectively. These are separate budget views, not additive, and cannot attribute charges to Abiliti360 alone. No new paid infrastructure was created in Phase 62 or 63. The promotional credit balance and current Amplify allowance were not rechecked. Do not present the initial December estimate as a guaranteed running cost.

## Monthly estimate

| Item | Estimate and assumptions |
| --- | --- |
| Amplify Gen 3 hosting and builds | **$0** on the Basic plan. AWS lists 5 vCPU-hours, 400 GB-hours of hosting memory, 100 GB of transfer and 1 million requests per month. Allowances are shared. Reaching a Basic allowance can pause the corresponding service, including public delivery. |
| CloudWatch Logs | **$0 incremental** if build and sampled access logs fit inside the account's remaining free allowance. AWS documents 5 GB shared across log ingestion, storage and Insights queries. Excess log use can incur charges separately. |
| Application services | No paid inference, dedicated application database, scheduled job or custom domain was configured by this release. |
| Total under these assumptions | **$0 per month** for a small demo. The active Amplify plan and remaining quotas still need console confirmation. A paid plan or other AWS usage changes the estimate. |

Preview deployments also consume resources. The sample percentage is for log delivery, not a discount on requests. A budget alert does not cap spending.

## How to update this record

1. In [Amplify Plan usage](https://console.aws.amazon.com/amplifygen3/plan/usage), record the active plan, cycle dates and remaining compute, memory, requests and transfer. Check again before judging.
2. In **Billing and Cost Management → Bills**, select the month and expand Amplify and CloudWatch by region. Record charges before credits and the net amount separately. If a line combines several apps, label it as shared.
3. Compare **Budgets → Actual spend** with **Credits → Amount remaining** privately. Use the final bill when available. Append the date, scope and assumptions without publishing account numbers, credit IDs, customer data or screenshots of billing pages.

[AWS Amplify pricing](https://aws.amazon.com/amplify/pricing/) · [Allowances and separate charges](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html) · [CloudWatch pricing](https://aws.amazon.com/cloudwatch/pricing/)

## Isolated authentication test

On 14 December 2026, the Phase 12 test stack reached CREATE_COMPLETE in us-east-1. The cost budgets still showed $0.00 of monthly spending after the tests. An itemised cost for these resources is unavailable. The [test estimate](PRIVATE_ACCOUNTS.md#cost-and-verification) is under $0.01 per month for the stated request volume and eligible Cognito allowance, before ancillary expenses. The approved sandbox remains provisioned. Production and shared previews have no account settings.
