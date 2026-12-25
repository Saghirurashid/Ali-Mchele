# ALI MCHELE – KARIBU YAKO

A React + Vite + Tailwind website for a rice retail/wholesale business in Dodoma, Tanzania. Currency is TZS only. The interface includes Kiswahili and English. There are no online payment integrations.

## Included in this project
- Customer-facing homepage, product catalogue and product details
- Email/password and Google customer sign-in, optional registration and password reset (Firebase Authentication)
- Customer order form with guest checkout and WhatsApp click-to-chat
- Customer account portal with profile completion, editable delivery details, favorites, order statistics and order tracking
- Role-protected dashboards: Sellers use assigned orders, POS and personal sales history; managers handle products, customers, orders and stock movements; directors additionally manage employee roles, audit history, expenses and business contact settings
- Atomic POS receipts for up to four distinct products, with stock movement history and offline payment confirmation by authorized staff
- Stock-in and stock-out transactions, with movement history and audit entries recorded atomically with the stock change
- Order status transitions are validated; online orders deduct stock when confirmed, while manual orders deduct stock exactly once when entered
- Sales reports distinguish delivered orders from recorded POS sales. Product purchase costs are stored in a staff-only Firestore collection and snapshotted onto orders when entered/confirmed; estimated profit is withheld when any included sale lacks verified cost data.
- Firestore data services, security rules and indexes
- Cloudinary image upload for products and customer profile photos: only the secure URL is saved in Firestore
- Vercel SPA rewrite and Firebase Hosting configuration
- TZS formatting and Kiswahili/English language switch

## 1. Requirements
- Node.js 20+ and npm
- Firebase project with Email/Password and Google Authentication providers, plus Cloud Firestore
- Cloudinary account with an unsigned upload preset
- GitHub and Vercel accounts for the deployment workflow

**Firebase free-plan note:** This version does not require Firebase Cloud Functions or Firebase Storage, so the core app can use Firebase Spark-plan Authentication and Firestore quotas. Cloudinary hosts product images separately. Free-plan limits apply; usage beyond quotas or certain Firebase features may require a paid plan. Check current Firebase and Cloudinary pricing before production use.

## 2. Local setup
```bash
npm install
cp .env.example .env
```
Fill `.env` with Firebase Web App settings, Cloudinary cloud name/upload preset, and the business WhatsApp number in international digits format (for example `2557XXXXXXXX`, without `+`).

```bash
npm run dev
```

For emulator-only accounts, seeded demo data, and role/security tests, follow [TESTING_GUIDE.md](./TESTING_GUIDE.md). Production demo accounts and clearly labeled sample transactions can be created separately with guarded Admin SDK scripts. Their temporary passwords belong in the local, Git-ignored `DEMO-ACCOUNTS.md`, never in source control.

## 3. Firebase setup
1. Create a Firebase project and register a Web App.
2. Enable Authentication > Sign-in method > Email/Password and Google; add the exact deployed hostname (for example, `ali-mchele.vercel.app`, without `https://` or a path) under Authentication > Settings > Authorized domains.
3. Create Cloud Firestore in production mode.
4. Install Firebase CLI: `npm install -g firebase-tools`, then `firebase login`.
5. In this project directory run `firebase use --add` and select your Firebase project.
6. Deploy Firestore rules and indexes:
```bash
firebase deploy --only firestore:rules,firestore:indexes
```

Google sign-in creates a customer role profile from the Firebase Authentication account; the customer then completes their phone and delivery address. Customer profile and favorites updates are limited to the authenticated UID, and Firestore rules require a complete profile before an authenticated customer can place an order. Firestore rules validate online order price and totals against the product document. Purchase costs live in the staff-only `productCosts` collection and are not exposed in public product documents. Online orders are initially pending. When a manager confirms an order, the app uses a Firestore transaction to deduct stock, snapshot the current purchase cost, and add a stock movement record. Manual orders do those steps in the same transaction in which the order is created. The rules prevent customers from changing product prices or reading other customers' orders, and limit employee-role changes and expense access to Directors.

## 4. Provision a Director profile

The app reads roles from `users/{Firebase Authentication UID}` in Firestore; it does not use Custom Claims. Public registration can only create customer profiles. Do not assign a staff role from frontend code or expose Admin SDK credentials to the browser.

Create the Director's account through Firebase Authentication first. Then use an authorized local Google Cloud identity with Firebase Authentication user lookup and Firestore write permissions:

```powershell
gcloud auth application-default login
```

From the project directory, inspect the existing Auth account and matching profile without writing:

```powershell
node scripts/provision-director.js --project=ali-mchele --email=REAL_AUTH_EMAIL --dry-run
```

After confirming the returned UID and email identify the intended Director, provision the profile:

```powershell
node scripts/provision-director.js --project=ali-mchele --email=REAL_AUTH_EMAIL --confirm-director-provisioning
```

The Admin SDK script looks up the existing Auth user; it never creates or changes Auth accounts. It uses that user's actual UID, upserts only `users/{uid}` with `uid`, `email`, `name`, `phone`, `role`, and `createdAt`, preserves other existing fields, and verifies the resulting profile. It refuses emulator targets, `.test` addresses, other Firebase projects, and writes without the explicit confirmation flag. Keep any service-account key outside the repository; local service-account JSON filenames are Git-ignored.

To grant a Seller or Manager role, have an authorized Director use the Team access dashboard. Firestore Security Rules prevent customers and managers from granting themselves staff roles.

## 5. Optional demo accounts in the real Firebase project

The ten fictional ALI-MCHELE demo profiles use reserved `example.com` addresses and are not created by public registration. To provision them, use a trusted local machine with Firebase Auth user-management and Firestore write permissions. Keep all temporary passwords in the ignored local `DEMO-ACCOUNTS.md`; never commit that file, passwords, or Admin SDK keys.

```powershell
gcloud auth application-default login
node scripts/provision-demo-accounts.js --project=ali-mchele --dry-run
# Set ALI_MCHELE_DEMO_PASSWORDS to the private JSON mapping in DEMO-ACCOUNTS.md.
node scripts/provision-demo-accounts.js --project=ali-mchele --confirm-demo-provisioning
Remove-Item Env:ALI_MCHELE_DEMO_PASSWORDS
```

The script refuses other projects and emulators, checks every address before writing, and will not modify an existing Auth account or non-demo profile. It creates Auth users and corresponding `users/{uid}` profiles (plus `customers/{uid}` for customers), and marks each as `TEST DATA`.

After verifying the demo accounts, preview and seed the optional sample products, orders, POS transactions, inventory movements, and expense using:

```powershell
node scripts/seed-live-demo-data.js --project=ali-mchele --dry-run
node scripts/seed-live-demo-data.js --project=ali-mchele --confirm-demo-seeding
```

This separate script requires the demo Auth users and profiles, checks that any existing records at its fixed demo IDs are already marked test data, and labels every created record `TEST DATA`. Dashboard totals and financial reports exclude those records. To generate a replacement password for a verified demo account, run `node scripts/reset-demo-password.js --project=ali-mchele --email=DEMO_ACCOUNT_EMAIL`; update only that account's entry in the private local credential document. The application's regular test accounts and test suite seed remain emulator-only.

## 6. Image uploads
Create a Cloudinary unsigned upload preset restricted to image files and allow the `ali-mchele/products` and `ali-mchele/customers` folders. Add the cloud name and preset to `.env`. The app checks file type and an 8 MB maximum, uploads the image, receives a secure URL, and stores that URL in the corresponding product or customer profile. Never put Cloudinary API secrets in frontend environment variables.

## 7. Deploy to GitHub + Vercel
1. Create a GitHub repository and push this project.
2. Import the repository in Vercel.
3. In **Project Settings > Environment Variables**, add these Firebase Web App values for **Production** (and Preview if preview deployments should use Firebase):
   - Required: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
   - Optional: `VITE_FIREBASE_MEASUREMENT_ID` (Analytics only)
   - Optional feature settings: `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, `VITE_WHATSAPP_NUMBER`
   - Local-emulator-only settings: `VITE_USE_FIREBASE_EMULATORS`, `VITE_FIREBASE_AUTH_EMULATOR_URL`, `VITE_FIRESTORE_EMULATOR_HOST`, `VITE_FIRESTORE_EMULATOR_PORT`

   Copy Firebase values from **Firebase Console > Project settings > General > Your apps > Web app config**. `VITE_FIREBASE_PROJECT_ID` must be `ali-mchele` for the existing Firebase project. Vercel builds the frontend with these values, so adding them does not require or permit committing `.env`. Do not set any emulator variables in Vercel; emulators are local-development-only.
4. Set Build Command to `npm run build` and Output Directory to `dist`.
5. Save the variables, then redeploy the latest deployment so Vite embeds them in the production build. `vercel.json` handles React Router page refreshes. If Firebase is not configured, the site reports the names of the missing required variables instead of enabling sign-in.

Alternative Firebase Hosting:
```bash
npm run build
firebase deploy --only hosting
```

## Important production notes
- Confirm the WhatsApp number, business phone, exact address, and opening hours in **Director dashboard → Settings**. The initial public WhatsApp contact defaults to the number supplied in the project brief (`255686347490`); the Director can change it without a frontend rebuild.
- Add actual rice product names, descriptions, TZS prices, images and stock quantities.
- Guest orders are stored for staff and cannot be viewed in a customer account. Signed-in orders are linked to the customer's UID.
- Stock for online orders is deducted when a pending order is confirmed, not when the customer first submits it. This avoids silently reserving stock for unconfirmed enquiries; staff should review pending orders promptly.
- Manual orders deduct stock at entry. Cancelled orders are not automatically restocked; use a documented stock-in adjustment after verifying returned goods.
- Delivered-order revenue and POS sales are reported separately; POS payment confirmation is manual. Expense records are available to Directors. Estimated profit is withheld if any included sale lacks a verified cost snapshot. This is not a certified accounting report.
- Supplier purchasing, employee payroll, tax invoices, exports, delivery charges, automated financial reconciliation, social-media settings, and Cloudinary asset deletion are not implemented. Verify local accounting and operational requirements before relying on this application for statutory reporting.
- Add Firebase App Check, email verification, backups, monitoring, privacy/terms pages and operational testing before public launch.

## Currency policy
All prices and totals are numeric TZS values. Do not enter USD, EUR or another currency in product/order records.
