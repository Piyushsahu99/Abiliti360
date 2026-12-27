# Equipment marketplace

The production stack `abiliti360-rentals-production` in us-east-1 uses a Cognito JWT authorizer, an HTTP API, a Python Lambda function and a dedicated DynamoDB on-demand table. Generate the template using `node backend/rental-stack.mjs`. The production web origin is the only allowed browser origin. The client selects the public URL for its production pool. A separate environment can set VITE_RENTAL_API to its own endpoint with the /rentals path. Keep credentials out of Vite variables.

## Data and permissions

- The service checks the active Cognito access token and verified email. Only a current Moderator or Administrator can publish or reject a submission. Listing review is not an inspection of the physical equipment.
- A member can request another member’s listed item. The owner supplies a public pickup point and time on approval. Members agree on handover offline and match the request number. Private pickup instructions are visible to the parties and cleared at cancellation or completed return.
- Dates are inclusive in India. Each listing represents one physical item. Approval declines overlapping pending requests. A conditional version check prevents conflicting updates. Refresh after a conflict. Pausing a listing stops new requests and does not end a loan.
- Borrowers can cancel before collection or request a return afterwards. Owners record collection and receipt. No payment or automatic courier booking occurs. Owners may arrange delivery and mark dispatch; recipients confirm receipt. Closing an account does not remove DynamoDB records. Finish rentals and pause listings before account deletion.
- Membership IDs are server-side. Clients receive their own requests or requests for their listings. Other members see reserved dates only. Do not enter contact details, medical records or home addresses.

## Optional owner location

For an approved, dispatched owner-arranged delivery, the owner can consent to share the latest approximate point. The recipient explicitly checks it. The server authorizes only the owner and recipient of the booking; no staff override, route history or estimated arrival time is offered. The browser rounds coordinates to three decimals before sending. The point cannot be read after 120 seconds or after delivery completion. DynamoDB TTL deletes expired rows asynchronously; it is not a guaranteed physical deletion deadline. Stop attempts to replace the coordinates with a short-lived revocation marker. Closing or hiding the browser stops owner updates best-effort. An optional external map link discloses the coordinate to the map provider only on click. Do not share from home or off duty.

[PR #48 rollout record](https://github.com/Piyushsahu99/Abiliti360/pull/48#issuecomment-8094503080) confirms the existing rental stack update, narrow delivery:* permission, successful deployment and eight rental backend tests. The simulated browser test is not evidence of real-device GPS or a completed loan.

## Operations

Run `CHROME_PATH=/path/to/chromium npm run test:rentals` with Node 24 and Python 3.10+. Browser tests isolate three sessions and use the real Python state transitions with simulated Cognito and storage. No cloud test entries are created.

The first release reads the catalog in pages of 25 with a consistent scan and caps each listing at 200 historical requests. Monitor read costs as inventory grows. Add indexed search and archival before scaling. API Gateway, Lambda, and DynamoDB usage can incur charges. Stack deletion retains the inventory table.


Location privacy note: hiding or leaving the page stops device sharing immediately; authenticated keepalive revocation is best effort. If networking or browser shutdown prevents confirmation, the latest point remains inaccessible after its two-minute expiry.
