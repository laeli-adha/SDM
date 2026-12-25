# Saku — finance tracker & notes

Offline-first personal finance and notes app built with Expo / React Native for
Android and web.

## Start

```sh
npm install
npm run web
# or
npm start
```

For a local Android build, run `npx expo run:android` with Android Studio and
the Android SDK installed.

## Included

- First-launch user ID setup; the starter `main` wallet and sample income /
  expense categories are created automatically.
- Wallets with opening balances, default-wallet selection and a confirmation
  step before deleting a wallet and its transactions.
- Wallet and category creation/editing use popups; deleting a category requires
  typing its name and removes transactions that use it.
- Multi-item income and expense transactions. Category choices are filtered by
  transaction type.
- Dashboard total across wallets and a separate date-ordered all-transactions
  table.
- Wallet transfers create a paired expense on the sender and income on the
  receiver; the pair can be inspected and deleted together.
- Notes with a Quill rich-text editor on web, background colors and labels.
- Currency and light/dark preferences.
- Optional transaction guard that rejects an action when it would lower a
  wallet's ending balance below zero.
- Web data is stored in separate Dexie tables (`note`, `transactionCategory`,
  `users`, `transactions`, `wallets`, `settings`, and `noteLabels`); each
  user-owned row references `users.id` through `userId`. Android uses local
  device storage. Records include `createdAt` and `updatedAt` timestamps.

All data stays on the current device; syncing between devices is not enabled.

## Structure

- `App.tsx` composes app state, persistence, and routes.
- `src/components/Navigation.tsx` provides desktop sidebar and mobile drawer.
- `src/pages/` contains independent wallet, category, and preference pages.
- `src/storage.ts` isolates platform-specific persistence.