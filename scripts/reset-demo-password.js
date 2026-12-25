import { randomBytes } from 'node:crypto';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { DEMO_ACCOUNTS, DEMO_PROJECT_ID } from './demo-accounts.js';

function parseArgs(argv) {
  const options = {};
  for (const argument of argv) {
    const match = argument.match(/^--(project|email)=(.*)$/);
    if (!match) throw new Error('Use --project=ali-mchele --email=DEMO_ACCOUNT_EMAIL.');
    options[match[1]] = match[2].trim();
  }
  if (options.project !== DEMO_PROJECT_ID) {
    throw new Error(`Refusing to change passwords outside Firebase project "${DEMO_PROJECT_ID}".`);
  }
  if (!DEMO_ACCOUNTS.some((account) => account.email === options.email)) {
    throw new Error('Choose one of the documented demo account emails.');
  }
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('This script changes passwords in the live Firebase project only.');
  }
  return options;
}

async function resetDemoPassword(options) {
  const app = initializeApp({
    credential: applicationDefault(),
    projectId: options.project
  }, `ali-mchele-demo-password-${Date.now()}`);
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  try {
    const account = DEMO_ACCOUNTS.find((item) => item.email === options.email);
    const user = await auth.getUserByEmail(account.email);
    const profile = await firestore.collection('users').doc(user.uid).get();
    if (user.customClaims?.aliMcheleDemo !== true
      || !profile.exists
      || profile.data().isTestData !== true
      || profile.data().role !== account.role) {
      throw new Error('The account is not a verified ALI-MCHELE demo user; no password was changed.');
    }

    const password = randomBytes(24).toString('base64url');
    await auth.updateUser(user.uid, { password });
    console.log(`New temporary password for ${account.email}: ${password}`);
    console.log('Store it privately and remove this terminal output from shared logs.');
  } finally {
    await app.delete();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await resetDemoPassword(parseArgs(process.argv.slice(2)));
  } catch (error) {
    console.error(`Demo password reset failed: ${error.message}`);
    process.exitCode = 1;
  }
}
