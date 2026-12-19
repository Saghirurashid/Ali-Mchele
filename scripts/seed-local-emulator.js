import { seedTestAccounts } from './seed-test-accounts.js';

process.env.GCLOUD_PROJECT = 'demo-ali-mchele';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';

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
