# Contributing to EleksMaker TF-05 Web Editor

Thank you for helping improve the project. Small, focused changes are easiest to review and safest to test on hardware.

## Development setup

1. Fork the repository and create a branch with a concise name, such as `fix/rgb-write-delay`.
2. Install the locked dependencies:

   ```bash
   npm ci
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Before opening a pull request, run:

   ```bash
   npm run lint
   npm run build
   ```

## Issues and pull requests

- Search existing issues before creating a new one.
- Describe the user-visible behaviour, the browser and operating system used, and the relevant device/firmware version when known.
- Keep pull requests focused on one change. Explain why it is needed and include screenshots for visible UI changes.
- Do not include device serial numbers, personal configuration exports, credentials, private keys, access tokens, or other sensitive data in issues, pull requests, screenshots, or logs.

## WebHID and hardware changes

Changes under `src/lib/hid.ts` can write data to a physical device. Treat them as hardware-affecting changes.

- Document the report ID, command bytes, timing assumptions, and source of the protocol evidence in the pull request.
- Test read operations before write operations whenever possible.
- Test on a real TF-05 and state the tested firmware version if it is available.
- Explain how the device recovered or how the original configuration was preserved if the test did not behave as expected.
- Never claim support for an untested firmware version or another device model.

## Code style

Follow the existing TypeScript and React patterns. Prefer readable names and narrowly scoped changes. If behaviour changes, update the README or relevant comments so the limitation is discoverable to future contributors.

## Community standards

By participating, you agree to follow the [Code of Conduct](.github/CODE_OF_CONDUCT.md). For suspected vulnerabilities, follow the [Security Policy](.github/SECURITY.md) instead of opening a public issue.
