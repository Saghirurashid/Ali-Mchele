import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { TEST_ACCOUNTS, TEST_PROJECT_ID } from './test-accounts.js';
import { seedDemoData } from './seed-demo-data.js';

function assertLocalEmulators() {
  const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
  const projectId = process.env.GCLOUD_PROJECT;
  const localAuthHosts = ['127.0.0.1:9099', 'localhost:9099'];
  const localFirestoreHosts = ['127.0.0.1:8080', 'localhost:8080'];

  if (process.env.NODE_ENV === 'production'
    || projectId !== TEST_PROJECT_ID
    || !localAuthHosts.includes(authHost)
    || !localFirestoreHosts.includes(firestoreHost)) {
    throw new Error(
      'Refusing to seed accounts: run only with the demo-ali-mchele Auth and Firestore emulators.'
    );
  }
}

export async function seedTestAccounts() {
  assertLocalEmulators();
  const app = initializeApp({ projectId: TEST_PROJECT_ID }, `ali-mchele-seed-${Date.now()}`);
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  try {
    const seeded = [];
    for (const account of TEST_ACCOUNTS) {
      let user;
      try {
        user = await auth.getUserByEmail(account.email);
        user = await auth.updateUser(user.uid, {
          password: account.password,
          displayName: account.name,
          emailVerified: true,
          disabled: false
        });
      } catch (error) {
        if (error.code !== 'auth/user-not-found') throw error;
        user = await auth.createUser({
          email: account.email,
          password: account.password,
          displayName: account.name,
          emailVerified: true
        });
      }

      const profile = {
        uid: user.uid,
        name: account.name,
        email: account.email,
        phone: account.phone,
        region: account.region,
        district: account.district,
        ward: account.ward,
        street: account.street,
        role: account.role,
        isTestData: true,
        testLabel: 'TEST DATA',
        createdAt: FieldValue.serverTimestamp()
      };
      await firestore.collection('users').doc(user.uid).set(profile, { merge: true });

      if (account.role === 'customer') {
        await firestore.collection('customers').doc(user.uid).set(profile, { merge: true });
      }
      seeded.push({ email: account.email, role: account.role, uid: user.uid });
    }

    await seedDemoData(firestore, seeded);
    return seeded;
  } finally {
    await app.delete();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  seedTestAccounts()
    .then((accounts) => {
      for (const account of accounts) {
        console.log(`Seeded emulator user ${account.email} (${account.role})`);
      }
      console.log('These users exist only in the local Firebase Emulator Suite.');
    })
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
