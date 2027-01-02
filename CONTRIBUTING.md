# Contributing

Use Node 24 and `npm ci` for development. Run `npm run typecheck`, `npm test`, `npm run test:stories`, `npx playwright install --with-deps chromium`, `npm run test:browser`, `npm run build-storybook` and `npm run test:storybook` before submitting a release change.

Run `npm run storybook` for the documentation and executable component examples. Private demos are intentionally ignored and are not required by CI. Add tests for defects, update the API reference and migration notes for contract changes, document performance assumptions, and use English code comments. Do not add a UI framework as a mandatory runtime dependency. Follow the repository license; see RELEASE.md for publishing rules.
