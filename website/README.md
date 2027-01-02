# AutoForma documentation

The standalone React + Mantine site is maintained separately from the library's npm runtime. All examples execute against the repository's current engine via a Vite alias. Their displayed source imports the public `autoforma-react` package so it can be copied into an external app.

From the repository root:

```bash
npm ci
npm ci --prefix website
npm run docs
npm run build:docs
npx playwright install chromium
npm run test:docs
```

Add guides under `src/content`, runnable examples under `src/examples`, and register them in `src/pages.ts`. The article uses a standard Markdown renderer, example markers, and sources imported directly from the runnable files. Project-level architecture, migration and release notes are rendered directly from the repository documents.

The website uses hash routes so deep links work on GitHub Pages without a server rewrite. Links to the previous documentation pages redirect through the route mapping. The GitHub Actions docs workflow builds and tests before deploying to the existing Pages URL. Website assets and dependencies are not part of the npm package.
