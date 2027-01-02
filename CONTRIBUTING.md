# Contributing

Use Node 24 and `npm ci` for development. Run `npm run typecheck`, `npm test`, `npx playwright install --with-deps chromium`, `npm run test:browser`, `npm ci --prefix website`, `npm run build:docs` and `npm run test:docs` before submitting a release change.

Run `npm ci --prefix website` and `npm run docs` for the documentation and executable component examples. Private demos are intentionally ignored and are not required by CI. Add tests for defects, update the API reference and migration notes for contract changes, document performance assumptions, and use English code comments. Do not add a UI framework as a mandatory runtime dependency. Follow the repository license; see RELEASE.md for publishing rules.
