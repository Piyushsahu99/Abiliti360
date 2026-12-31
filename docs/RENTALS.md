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


## Proposed member resale and organization workflow (not live until tested and deployed)

1. Sign in and complete the existing in-person verification, or submit an organization profile in /organizations with its authorized representative. A different moderator must approve the organization.
2. List a real item separately for rental or permanent resale. Institutions list only equipment confirmed surplus for the dates entered, not their total holdings. The server records the name from the approved organization profile at submission; this is not proof that the item itself was inspected. No seeded real organization or stock is created by this change.
3. Renters choose dates, buyers choose a single handover date, and either can request delivery. The owner chooses the agreed method when approving. One approved resale blocks all other requests, and completed pickup/delivery marks the sale and listing final. No payment collection or escrow is provided.
4. If a third-party courier is selected, book it independently at [Porter](https://porter.in/) or [Uber Parcel](https://www.uber.com/in/en/item-delivery/), subject to availability, allowed goods, packaging, vehicle limits and fees. Owner/recipient status updates are manual. No courier location or ETA is inferred. Owner-only GPS remains optional and expires after 120 seconds; external courier bookings cannot use it.
5. Confirm item condition, safe fitting and any necessary professional checks. Personal supports and hearing devices must be new.
6. Before release, update the existing rental Lambda and deploy the matching frontend only after build/browser tests. No new AWS resources are required.

## Partner inventory

Approved representatives can open Manage surplus equipment in the organization portal. Use My listings and Refresh before a handoff. A listing represents one physical unit. Listings are moderated separately. The organization filter reflects affiliation recorded at creation, not ongoing accreditation.

Unbooked rentals use the current IST date at render time and the last fetched snapshot. They exclude sales, unpublished and out-of-window items, overlapping reservations, outstanding collections, returns in progress and approved dispatches. Pending requests are counted separately across all your listings and do not reserve dates. Confirm condition and physical availability yourself.

Connected guests can opt into fictional practice examples. Offline builds show practice directly. Neither creates live inventory.

## Handover checks

Both pickup and dispatch start on or after the agreed start date in India. Rentals must also be within the end date. Late receipt of an already dispatched item and late resale handover remain possible. A previous dispatch, collection or return request blocks the next handover even after the booked dates. The owner should confirm return only once the item is physically back. The same conditional version write protects both actions against stale updates. A repeated dispatch is rejected without a second write.

If a dispatched rental comes back without a recorded receipt, the owner can open the return section on the dispatched ticket and explicitly confirm physical possession. This closes the rental, removes pickup information and stops tracking access. Never use this for missing items, shipments in progress or unconfirmed possession. It does not apply to sales.

## Recovery equipment and shops

The member page defaults to rental and free lending. Member resale has its own tab. Direct shops and manufacturers to /marketplace to submit a product link for moderator review. Their product submissions are not rental inventory. This separates listing types and does not certify a seller's identity.

A renter can filter by neighbourhood, total equipment budget and duration. Multi-day estimates use the requested start or today (IST), include both end dates, and exclude transport. Dates can be adjusted on the request form. City previews load only on request. The optional OpenStreetMap neighbourhood search sends the listed area and city, never the private pickup details. Delivery GPS is separate.

The server limits each member to five new requests per listing per IST day, including later cancellations. A rental handover requires an owner declaration on every collection or dispatch. This is self-reported, not an inspection certificate. List only equipment permitted for shared use and follow the manufacturer's preparation requirements. Personal supports and hearing aids are new-only and limited to one recipient per listing. Returns pause these listings permanently. Staff must also check the category, including items submitted as Other. No medical suitability or stock is inferred.

## Keyboard and screen reader checks

In Browse, use Search by name or city to bypass the category buttons. Choose a duration and area without loading a map. Use Show matching listings and Tab to reach the first request button on an available member listing. Its accessible description includes the item, neighbourhood and price for the selected duration. Cancel should return focus to the initiating control. A successful form submission should focus the result message. In the shop, Skip to products moves focus past the expandable equipment guide.

The rental browser test checks focus and accessible description references with simulated accounts. Repeat with NVDA on Windows to verify actual speech and reading order.

## Voice, simple view and booking updates

In the member marketplace or shop, choose Search by voice and say an item or city in the interface language. The editable search field receives the result. It cannot submit a booking. Speech support depends on the browser and may use its online recognition service. The app does not send this audio or query to Gemini. Stop, Escape, typing, leaving the page or a 15-second timeout ends a session.

Simple view is a temporary member marketplace setting. The category selector remains under More filters. In-app equipment updates open the relevant owner listing or booking after account data loads. Approved handovers on the current IST date get priority on refresh. These are in-app updates, with no new SMS or email delivery.

## Date planning and seller onboarding

Open Check available dates on a reusable rental request. Each start button checks the full selected duration against inclusive reserved dates and the listing end. Native date inputs remain available. Selecting a date updates both fields without submitting. Availability reflects the last loaded listing and requires owner approval.

My listings counts overdue items once per rental listing when physical possession is outstanding after the end date in India. Dispatched items, collected items and requested returns count until returned. The shop guide explains product submission and staff review. Seller stock and checkout remain on the external site.
