# Ivory Fleet

Ivory Fleet is an internal admin-only mobile application for managing a car rental fleet. It runs on Expo and React Native.

- **Fleet Schedule** shows a weekly or monthly timeline. Add vehicles, select a day to view its availability, and create or edit rental, maintenance, and blocked periods. The app rejects overlapping entries for a vehicle. Use **Mark available** on a vehicle to release the selected day.
- **Financials** totals revenue and operating expenses from dated entries and calculates net profit as revenue minus expenses. Filter by day, month, or year and by vehicle. Record rental payments and expenses with **Add transaction**.

The workspace uses Philippine pesos and the Asia/Manila business date.

## Browser preview

```sh
npm ci
npm run web
```

The preview opens with eight sample vehicles. Changes are temporary and reset when the page reloads.

## Native app

Run a development build on an iOS or Android device configured with a passcode or supported biometrics.

```sh
npx expo run:ios --device
# or
npx expo run:android --device
```

The native workspace starts empty, requires device authentication, locks when backgrounded, and stores records in on-device SQLite. It is designed for a single administrator on a managed device. A shared fleet across multiple devices requires organizational sign-in and a shared backend.

## Checks

```sh
npm run lint
npx tsc --noEmit
```
