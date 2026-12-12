# Abiliti360

**Empowering every ability.** A local accessibility platform prototype for the AWS Amplify Your Ideas competition, Social Good (#social-good).

## Preview on Windows, macOS or Linux

Install Git and Node.js 24 with npm. Open a terminal in an empty parent folder.

```sh
git clone --branch phase-2-equipment https://github.com/Piyushsahu99/Abiliti360.git Abiliti360
cd Abiliti360
npm ci
npm run dev
```

Open the Local address printed by Vite, usually http://localhost:5173. Stop with Ctrl+C. No AWS account, keys or environment file needed.

Try **Get started**, expand **Support and mobility** and visit **Assistive Equipment**. Open **Accessibility settings**, change theme and text size and reload. Choose **Reset preferences** to restore defaults. All dashboard data is fictional. No requests, applications, AI responses or bookings are processed.

## Build and check

```sh
npm run build
npx playwright-core install chromium --only-shell
npm test
npm run preview
```

The build type-checks TypeScript and writes dist. Tests start their own local preview on port 4198. Set CHROME_PATH to an existing Chromium executable to skip the browser download. Automated checks cover selected WCAG rules and interactions. Manual screen reader and user testing remain necessary.

## Project guide

- [Requirements](docs/PRODUCT.md), [architecture](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md)
- [Development log](DEVELOPMENT_LOG.md), [current status](PROJECT_STATUS.md), [Toolkit evidence](docs/toolkit.txt)
- src/main.tsx contains the landing page, dashboard, navigation and page shell. src/Dialog.tsx supplies the shared dialog. src/settings.tsx owns preference persistence. src/modules.ts supplies route data. public/park.svg is the original hero illustration.
- amplify.jsonc proposes static hosting only. Nothing is deployed. Keep credentials out of source and browser variables.

For feedback use [GitHub issues](https://github.com/Piyushsahu99/Abiliti360/issues). Please omit personal details and private health information. Contributions should include keyboard checks, test results and a clear description of changes.

[MIT license](LICENSE)

## Try the Phase 2 marketplace

Open /equipment or choose Assistive Equipment on the home page. Use fictional examples only.

1. In Kanpur choose Rental, Delivery and 5 km. Open the adjustable walker.
2. Set the duration to three days. The estimate is ₹135 excluding delivery.
3. Save the demo request. Simulate acceptance, delivery and return. Delete the record when finished.
4. Reset filters and search for a wheelchair to try a free loan. Change city to Lucknow to compare the sample catalogue.

The 10 records in src/equipment/catalog.ts use made-up providers and distances from each city centre. No GPS, real inventory, payment, contact details, address, delivery service or provider verification is involved. Availability is a sample earliest start, not a guarantee for the full period. The demo permits one active request per listing per browser. It stores the listing ID, date, duration, delivery choice and simulated progress in localStorage. Anyone using this browser profile could see these records. Use Cancel request or Delete record to remove them.
