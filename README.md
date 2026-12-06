# Auto Fleet

Auto Fleet is the internal fleet and finance app for Ivory Car Rentals. It uses Expo SDK 58, React Native, and Expo Router. Business dates and transaction times use Asia/Manila, and amounts are in Philippine pesos.

- **Home** shows today’s date, the earnings chart, pickups and returns, and vehicle cards that open vehicle details.
- **Schedule** shows availability by day, week, or month. Calendar pickers show rented, maintenance, and blocked dates in distinct colors and prevent overlapping reservations for the same vehicle.
- **Financials** shows revenue, expenses, and net profit for a day, month, or year. Filter by vehicle, record transactions with a time, and export a seven-day or monthly PDF.
- **Account** manages the admin name and photo, the BPI receiving QR, and vehicle additions and removals.

## Run locally

Use npm and a Node.js version supported by the project’s Expo and React Native packages. The handoff checks used Node.js 26.8.1 and npm 11.19.1. Run commands from the `AdminAuto` directory containing `package.json`.

```sh
npm ci
npm run web
```

The browser preview opens with eight sample vehicles and resets on reload. Use it for demos and UI work with sample data.

For native verification, install an internal build on a device with a passcode or supported biometrics. The installed app starts with an empty workspace and retains its records on that device. See the [release guide](docs/RELEASE.md) for build instructions and device checks.

## Build an Android APK

From the `AdminAuto` directory, sign in to the Expo account that has access to this project, then start the internal Android build:

```sh
npx eas-cli@latest login
npx eas-cli@latest build --profile internal --platform android
```

The `internal` profile in [eas.json](eas.json) creates an installable APK. When the cloud build finishes, open its EAS build page to download or install the APK. See the [release guide](docs/RELEASE.md) for signing and device checks.

### Install the current Android build

Scan this QR code with an Android device to open the current build’s EAS install page:

![QR code for the current Auto Fleet Android build](docs/apk-install-qr.png)

You can also [open the EAS build page](https://expo.dev/accounts/timjoseph/projects/AdminAuto/builds/a0196885-d662-410a-97ef-7d4caf873247). Update the QR image and link when publishing a newer build.

## Checks

```sh
npm run lint
npx tsc --noEmit
npx expo export --platform all --output-dir dist
```

The export command checks that the iOS, Android, and web JavaScript bundles can be produced. Signed installable builds are created with EAS Build.

## Project map

| Location | Contents |
| --- | --- |
| [src/app](src/app) | Expo Router routes for Home, vehicle details, activity, Schedule, Financials, and Account |
| [src/features/shell.tsx](src/features/shell.tsx) | Branding, navigation, and the workspace lock |
| [src/features/model.ts](src/features/model.ts) | Data types, Manila business dates, schedule rules, and finance calculations |
| [src/features/workspace.tsx](src/features/workspace.tsx) | Shared workspace state and serialized writes |
| [src/features/storage.ts](src/features/storage.ts) | Native SQLite storage. The `.web.ts` companion uses demo data |
| [src/features/transaction-report.ts](src/features/transaction-report.ts) | PDF report content and totals |
| [app.json](app.json) | Expo configuration, app identifiers, icons, and native permissions |

Read the [admin guide](docs/ADMIN-GUIDE.md) for daily operations and the [release guide](docs/RELEASE.md) for maintenance and handoff.
