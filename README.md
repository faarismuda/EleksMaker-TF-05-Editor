# EleksMaker TF-05 Web Editor

[![Live Demo](https://img.shields.io/badge/Live_Demo-Try_in_Browser-2ea44f?style=for-the-badge)](https://faarismuda.github.io/EleksMaker-TF-05-Editor/)

A browser-based WebHID configurator for the EleksMaker TouchFish Keyboard TF-05 macropad. Remap keys and knobs, adjust RGB lighting, then write the configuration directly to the connected device without installing native driver software.

**[Launch EleksMaker TF-05 Web Editor](https://faarismuda.github.io/EleksMaker-TF-05-Editor/)** *(Requires a desktop Chromium-based browser)*

> This is an independent community project and is not affiliated with, endorsed by, or supported by EleksMaker.

## Screenshots

![A screenshot of the browser prompt to connect an EleksMaker TF-05.](docs/images/connet-screen.jpeg)

![A screenshot of the key mapping.](docs/images/editor-screen-1.jpeg)

![A screenshot of the RGB controls.](docs/images/editor-screen-2.jpeg)

## Features

- Connect to a compatible EleksMaker TF-05 with the browser's WebHID API.
- Read the configuration stored on the macropad.
- Configure keyboard shortcuts, media controls, mouse actions, and supported knob actions.
- Edit per-key RGB colours and lighting effects.
- Write the current configuration back to the device and reload it.

## Requirements

- An EleksMaker TouchFish Keyboard TF-05 macropad.
- A current desktop version of a Chromium-based browser (e.g. Chrome, Edge, Brave, Opera) with WebHID enabled.
- A secure context: the hosted app must use HTTPS. `localhost` works during development.
- A USB connection and permission to access the device when the browser prompts you.

WebHID is not supported by Firefox or Safari at the time of writing. Device behaviour can differ across firmware revisions.

## Quick start

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite, connect the TF-05, and allow the browser's device-access prompt.

To create a production build:

```bash
npm run lint
npm run build
```

## How to use it

1. Connect the TF-05 by USB and open the app in a Chromium-based browser.
2. Select **Connect** and choose the macropad in the browser prompt.
3. Let the app load the existing device configuration.
4. Edit key mappings or RGB settings.
5. Select **Write/Save** and wait for the success message before unplugging the device.

## Compatibility, limitations, and safety

The HID protocol in this project was reverse-engineered from the vendor application. It is intended for the TF-05 and has not been validated against every firmware revision or other EleksMaker products.

Writing a configuration changes the device. Read the existing configuration first, test changes one at a time, and keep the vendor tool available if you need to restore a known-good setup. Do not disconnect the macropad while a write is in progress.

## Contributing

Contributions are welcome, particularly device and firmware testing, protocol research, accessibility improvements, and documentation. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or pull request.

- [Report a bug](.github/ISSUE_TEMPLATE/bug_report.md)
- [Suggest a feature](.github/ISSUE_TEMPLATE/feature_request.md)
- [Security policy](.github/SECURITY.md)
- [Code of conduct](.github/CODE_OF_CONDUCT.md)

## Roadmap

- Verify compatibility with additional TF-05 firmware revisions.
- Improve coverage for advanced macro, mouse, and gesture actions.
- Add reproducible device-testing notes from the community.
- [x] Publish hosted HTTPS version on GitHub Pages: [https://faarismuda.github.io/EleksMaker-TF-05-Editor/](https://faarismuda.github.io/EleksMaker-TF-05-Editor/)

## License

Distributed under the [MIT License](LICENSE).
