# Release and documentation publishing

Current candidate: **2.0.0-rc.3**. No registry publication is implied by the existence of this file.

## Owner setup (once)

1. Confirm that the npm package is `autoforma-react` and that the repository is `sajinael98/autoforma-react`.
2. In npm package Settings → Trusted publishing, add a GitHub Actions trusted publisher with owner `sajinael98`, repository `autoforma-react`, workflow filename `publish.yml`, environment `npm-release`. Permit publishing. The npm package must already exist.
3. In GitHub repository settings, create environment `npm-release` and restrict deployments to the approved branch; configure required reviewers if desired. Enable Actions and ensure the default branch contains the workflow.
4. For documentation hosting, choose GitHub Actions as the GitHub Pages source and configure the `github-pages` environment as appropriate. The documentation workflow is separate, deploys documentation changes on master and can also be run manually.

Do not share npm passwords, access tokens, recovery codes or OTPs in chat or commit them to the repository. Trusted publishing uses short-lived OIDC credentials. See https://docs.npmjs.com/trusted-publishers/ and https://docs.npmjs.com/cli/commands/npm-dist-tag/.

## Before releasing

- Review the source and release notes on a separate branch before merging.
- Confirm package and lockfile versions are consistent and the planned version has not already been published.
- Run `npm ci`, `npm ci --prefix website`, and `npm run check` on a clean Linux environment. Confirm peer requirements and test representative React 18 and React 19 applications.
- Run `npm run benchmark`; investigate material regressions. Synthetic engine timings are not UI latency measurements.
- Run `npm pack --dry-run`; inspect the file list, verify ESM and declarations in a separate consumer project. No demo, credentials, development dependencies or private data should appear.
- Review accessibility, custom renderer semantics, keyboard usage, readonly, nested collections, async validation, dynamic schema cancellation and migration in real workflows.
- Verify all examples and documentation; don't deploy public docs before the corresponding package is available unless explicitly marked as preview.

Use the Actions workflow **Publish AutoForma prerelease**, select the approved ref and enter `publish-next`. It installs pinned dependencies, verifies the library, runs browser and documentation gates, creates the package, and passes that exact artifact to an isolated OIDC publishing job. The workflow publishes with the `next` dist-tag, leaving `latest` unchanged. A release failure must be investigated; never bypass checks to meet a deadline.

After publication verify:

```bash
npm view autoforma-react dist-tags
npm view autoforma-react@2.0.0-rc.3 version
npm install autoforma-react@next
```

Use the separate **Publish AutoForma documentation** workflow after its interaction tests pass, then check the deployed pages and README links. Verify the main package entrypoint and types in an external app.

## Stable release

Do not promote a prerelease to latest automatically. Validate actual integration in external projects, close identified release blockers and explicitly approve a new stable 2.0.0 version. Update the release workflow and package publish configuration as a reviewed change. Published versions are immutable; fix a bad candidate with a new version and adjust the next tag rather than trying to overwrite it. Keep the previous stable tag unchanged until approval.
