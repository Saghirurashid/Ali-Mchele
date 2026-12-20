# ALI MCHELE testing guide

The test accounts are real Firebase Authentication users in the **local Auth Emulator**, with matching Firestore profiles. They are never created in a production Firebase project. The seed script refuses to run unless it is pointed at the local emulators and the `demo-ali-mchele` project.

## Requirements

- Node.js 20 or newer
- npm
- Java 21 or newer for the Firestore emulator
- Firebase Emulator Suite (installed locally as a development dependency)

No Firebase service-account file, private key, or paid Firebase project is needed for emulator testing.

## Test credentials

These public, test-only credentials are created by the seed script:

| Role | Email | Password |
| --- | --- | --- |
| Customer | `customer@alimchele.test` | `Customer@12345` |
| Manager | `manager@alimchele.test` | `Manager@12345` |
| Director | `director@alimchele.test` | `Director@12345` |
| Seller | `seller@alimchele.test` | `Seller@12345` |

Do not use these passwords for real accounts or production.

## Configure a real Firebase project

The checked-in `.env.test` file contains only demo identifiers for local emulators. It is not a real Firebase configuration. For a real project:

1. In Firebase Console, create/select a project and add a Web App under **Project settings → General → Your apps**.
2. Enable **Authentication → Sign-in method → Email/Password** and **Google**.
3. Create a Cloud Firestore database.
4. Copy the Web App's `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, and `appId` into a local `.env`, using the variable names in `.env.example`.
5. Add the deployed website domain under **Authentication → Settings → Authorized domains**.
6. Deploy `firestore.rules` and `firestore.indexes.json`:

   ```powershell
   npx firebase deploy --only firestore:rules,firestore:indexes --project YOUR_FIREBASE_PROJECT_ID
   ```

Never put an Admin SDK service-account key in `.env`, the Vite frontend, or source control. The emulator seed uses the Admin SDK without production credentials.

## Run the application with persistent local emulators

Open a terminal in `Ali-Mchele-Project\ali-mchele` and install dependencies:

```powershell
npm install
```

In terminal 1, start Auth and Firestore emulators:

```powershell
npm run emulators
```

In terminal 2, create or reset the four emulator Auth users and role documents:

```powershell
npm run seed:test-accounts
```

The seed is idempotent: running it again updates the existing emulator users and their role profiles instead of creating duplicates.

In terminal 3, start Vite with emulator configuration:

```powershell
npm run dev:test
```

Open `http://localhost:5173`. The Emulator UI is available at `http://127.0.0.1:4000`.

### Test each role manually

- **Customer:** sign in with the customer account; open **Dashboard** to reach `/account`. Try `/admin` directly; it must redirect away. Customer registration always creates the `customer` role.
- **Manager:** sign in with the manager account; open **Dashboard** to reach `/admin`. Products, orders, customers, inventory and sales reports are available. `/admin/team`, `/admin/audit`, `/admin/settings`, and Director expense records are restricted.
- **Director:** sign in with the Director account; open **Dashboard** and confirm the Team access, Audit log and Settings sections are available.
- **Seller:** sign in with the seller account; use assigned orders, POS, and personal sales history. Product/settings management, expenses, and company-wide customer lists are restricted.
- Use **Logout** in the account/dashboard to end the session.

The test accounts exist in the emulator only. To reset all test data, stop the emulator process without `--import`/`--export`, then start it again and run `npm run seed:test-accounts`. The emulator starts with empty in-memory data by default.

## Automated tests

Run the complete Auth, UI-role, registration, email login, Google profile provisioning, Seller POS checkout, profile completion/editing, customer order history, language switching, route, and Firestore Rules suite:

```powershell
npm run test:firebase
```

This command starts temporary Auth and Firestore emulators, seeds the test accounts, runs the tests, and shuts the emulators down. The Firestore Rules tests check customer data isolation, role escalation prevention, Seller assignment boundaries, manager/Director permissions, online-order price validation, atomic manual-order stock deduction, POS stock deduction and payment-confirmation permissions.

The browser test mocks the Google popup response to exercise Google profile creation and onboarding; it does not contact Google OAuth. Verify the actual Google consent flow manually after enabling the provider and authorized domain in the Firebase project.

Run the production build separately:

```powershell
npm run build
```

The emulators and test script use demo project ID `demo-ali-mchele`, ports Auth `9099` and Firestore `8080`. The seed script explicitly rejects non-local emulator endpoints, a different project ID, and `NODE_ENV=production`.

## What these tests do not verify

Emulator success does not prove that a real Firebase project is configured correctly. Production Auth settings, deployed rules/indexes, Cloudinary uploads, WhatsApp links, and hosting still require configuration and a separate production smoke test. Never deploy the public test passwords as real user accounts.
