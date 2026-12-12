# Ability360

**Empowering every ability.** A local accessibility platform prototype for the AWS Amplify Your Ideas competition, Social Good (#social-good). The GitHub repository keeps its original spelling, Abiliti360.

## Preview on Windows, macOS or Linux

Install Git and Node.js 24 with npm. Open a terminal in an empty parent folder.

```sh
git clone --branch phase-1-foundation https://github.com/Piyushsahu99/Abiliti360.git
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
- src/main.tsx contains the landing page, dashboard, navigation and dialog. src/settings.tsx owns preference persistence. src/modules.ts supplies route data. public/park.svg is the original hero illustration.
- amplify.jsonc proposes static hosting only. Nothing is deployed. Keep credentials out of source and browser variables.

For feedback use [GitHub issues](https://github.com/Piyushsahu99/Abiliti360/issues). Please omit personal details and private health information. Contributions should include keyboard checks, test results and a clear description of changes.

[MIT license](LICENSE)
