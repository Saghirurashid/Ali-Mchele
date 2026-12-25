# Firebase setup

This application uses the existing Firebase project `ali-mchele`, Firebase Authentication, and Cloud Firestore. It does not use Firebase Storage or Firebase Admin credentials in the browser.

## Web app configuration

In Firebase Console, open **Project settings → General → Your apps → Web app config**. Copy the Web App values to `.env` or the matching Vercel environment variables:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=ali-mchele
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

The first six variables are required. `VITE_FIREBASE_MEASUREMENT_ID` is optional and only enables Analytics. Firebase Web App configuration is public client configuration; never put a service-account JSON file, Admin SDK private key, or other server credential in a `VITE_*` variable.

## Authentication

1. Enable **Authentication → Sign-in method → Email/Password** and **Google**.
2. Under **Authentication → Settings → Authorized domains**, add every exact hostname used by the app. Enter hostnames without a scheme, path, or trailing slash.
3. Public registration creates customer profiles only. A Director provisions staff roles from **Team access**; do not make privileged roles selectable during registration.

## Firestore

Create the database in production mode, then from the app directory deploy the checked-in rules and indexes:

```powershell
npx firebase deploy --only firestore:rules,firestore:indexes --project ali-mchele
```

The app's rules protect customer profiles and orders, staff-only purchase costs and expenses, Seller order assignments, POS transactions, and Director-only settings. Do not replace them with open rules. Keep production records intact when deploying rules or indexes.

## Provision the first Director

Create the intended account through Firebase Authentication, then use an authorized local Google Cloud identity and the guarded provisioning script. Review its dry-run output before confirming:

```powershell
gcloud auth application-default login
node scripts/provision-director.js --project=ali-mchele --email=REAL_AUTH_EMAIL --dry-run
node scripts/provision-director.js --project=ali-mchele --email=REAL_AUTH_EMAIL --confirm-director-provisioning
```

The script uses the existing Auth UID and never creates an Auth account. Keep any credentials used by local administration outside the repository.

## Local emulator tests

The automated Authentication, Firestore Rules, and UI tests use the local Firebase Emulator Suite and require Java 21+. See [TESTING_GUIDE.md](./TESTING_GUIDE.md).
