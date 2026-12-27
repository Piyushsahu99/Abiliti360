# Security policy

Abiliti360 supports people with disabilities. Protecting member identity, private conversations, location, and verification information is a priority.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting feature on the repository's Security tab if it is available, or email Piyush.sahu@aitdevents.in with the subject "Abiliti360 security report". Do not post vulnerabilities containing sensitive information in public issues, discussions, or pull requests.

Include affected functionality, reproducible steps using test accounts, the potential impact, and suggested remediation. Never include real disability documents, access tokens, passwords, private messages, or precise locations. Do not access other users' records or disrupt production to demonstrate a problem.

## Supported versions

Security fixes target the current main branch and maintained production deployment at https://abiliti360.amplify.app/. Older experimental branches are not maintained.

## Contributor safeguards

- Never commit credentials, identity documents, private keys, database exports, or production user data. Use synthetic test data.
- Keep provider secrets server-side in approved AWS secret storage; VITE_ variables are public build output, not secret storage.
- Apply least-privilege IAM and server-side authorization. Validate token identity, roles and resource ownership on every protected operation.
- Submit changes through reviewed pull requests and run release verification and dependency checks.
- If a secret may have been disclosed, rotate it at its issuer, update the authorized integration, and investigate its use. Deleting a file or commit alone is not enough.
- Avoid sending disability documents or personal information to third-party AI providers; honor explicit consent and retention limits.

This policy does not claim that the application has passed an independent security audit.
