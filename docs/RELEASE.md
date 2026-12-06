# Release and maintenance

Auto Fleet is configured as version `1.0.0` in `app.json` and `package.json`. Both native app identifiers use `com.ivoryfleet.admin`. Preserve the identifiers and signing credentials for future upgrades of the same installed app.

## Build an internal release

Use the business’s Expo account and signing credentials. For iOS ad hoc builds, use the business’s Apple Developer team and register the target device before the build. [Expo Build setup](https://docs.expo.dev/build/setup/) · [Expo internal distribution](https://docs.expo.dev/build/internal-distribution/)

1. Install dependencies with `npm ci` and run the checks in the [README](../README.md).
2. Run `npx eas-cli@latest login` and `npx eas-cli@latest build:configure` from the `AdminAuto` repository. Link the project to the business’s Expo account when prompted.
3. Add or update the `internal` profile under `build` in the generated `eas.json`, keeping any other profiles.

   ```json
   {
     "build": {
       "internal": {
         "distribution": "internal"
       }
     }
   }
   ```

4. For iOS ad hoc distribution, run `npx eas-cli@latest device:create` and register the intended test device. Run the build for each required platform.

   ```sh
   npx eas-cli@latest build --profile internal --platform android
   npx eas-cli@latest build --profile internal --platform ios
   ```

5. Install the build on the intended device and run the checks below. Share the installation link with authorized admins through the business’s internal channel. Keep signing files and real payment QR images outside the repository.

## Device acceptance checks

Run these with test records on every mobile platform you plan to distribute.

- [ ] Unlock with the device’s configured authentication, background and reopen the app, and verify **Lock workspace**.
- [ ] Add a vehicle and profile photo. Check photo access when allowed and denied. Relaunch and verify the records and photos are still present.
- [ ] Add rental, maintenance, and blocked dates. Check the disabled date colors, an overlapping range, and pickup and return dates. Verify that removing a vehicle with an upcoming rental is blocked.
- [ ] Add revenue of ₱1,000 and an expense of ₱250 to the same vehicle and business date. Verify ₱750 net profit, transaction times, and date and vehicle filtering. Archive the vehicle after clearing any outstanding rentals and verify the entries still appear under its Financials filter.
- [ ] Export both PDF ranges. Open the saved PDFs and compare the range, vehicle scope, entries, and totals with Financials.
- [ ] Add a receiving QR for an approved test account and verify the recipient displayed by the payer’s payment app. Confirm any authorized test transfer separately in BPI.

## Maintenance notes

- The native workspace is stored as JSON under the SQLite key `ivory.workspace.v1`. Keep stored fields backward compatible or migrate existing records before shipping an update. Photos live in the app’s documents directory and workspace records reference their filenames.
- The browser uses a seeded in-memory workspace and skips the native device lock. Use the native app on a managed device for business data.
- Before updating an existing installation, verify the upgrade over test data, including images and archived vehicle transactions. Keep the signed build and its source revision together.
- Run Git commands inside `AdminAuto`. If a push returns HTTP 403, check which GitHub account your HTTPS credential is using and whether it has write access to the repository. Changing the commit author does not change the account used to push.
