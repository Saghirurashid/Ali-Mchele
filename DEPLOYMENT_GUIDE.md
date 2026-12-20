# Deployment guide

## Vercel

Import the intended ALI-MCHELE GitHub repository into Vercel. Set the project root to the directory containing this app's `package.json`, use `npm run build`, and set the output directory to `dist`.

Add these Firebase variables in **Project → Settings → Environment Variables** for **Production** (and Preview if preview deployments should use Firebase):

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID=ali-mchele
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
```

`VITE_FIREBASE_MEASUREMENT_ID`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, and `VITE_WHATSAPP_NUMBER` are optional. The business WhatsApp number defaults to `255686347490` and can be changed by a Director in **Settings** after deployment. Do not set Firebase emulator variables in Vercel.

Vite embeds environment values at build time. After changing a Vercel environment variable, create a new deployment. Also add the production hostname to **Firebase Console → Authentication → Settings → Authorized domains** and ensure Google is enabled under **Sign-in method**.

## Firestore deployment

From the app directory, deploy only Firestore rules and indexes:

```powershell
npx firebase deploy --only firestore:rules,firestore:indexes --project ali-mchele
npm run build
```

Do not run destructive migrations or seed scripts against production. The emulator test accounts and sample test records are for the local demo project only.

## Git safety

Before committing or pushing, verify the current directory, branch, worktree, and `git remote -v`. Push only from a clone whose `origin` is the intended ALI-MCHELE repository and whose authenticated GitHub account has write permission. Do not change an unrelated remote or overwrite existing commits.
