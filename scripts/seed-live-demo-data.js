import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { DEMO_ACCOUNTS, DEMO_PROJECT_ID } from './demo-accounts.js';
import { seedDemoData } from './seed-demo-data.js';

const demoProductIds = [
  'demo-kilombero',
  'demo-super',
  'demo-morogoro',
  'demo-dakawa',
  'demo-sindano',
  'demo-aromatic',
  'demo-parboiled',
  'demo-brown',
  'demo-family',
  'demo-premium'
];

const demoDocumentRefs = [
  ...demoProductIds.flatMap((id) => [
    ['products', id],
    ['productCosts', id],
    ['inventoryMovements', `demo-stock-in-${id}`]
  ]),
  ...[
    'demo-order-pending',
    'demo-order-confirmed',
    'demo-order-processing',
    'demo-order-ready',
    'demo-order-delivered'
  ].map((id) => ['orders', id]),
  ...['demo-pos-sale-one', 'demo-pos-sale-two'].map((id) => ['posSales', id]),
  ...['demo-pos-movement-1', 'demo-pos-movement-2'].map((id) => ['inventoryMovements', id]),
  ['expenses', 'demo-expense-delivery']
];

function parseArgs(argv) {
  const options = { dryRun: false, confirmed: false };
  for (const argument of argv) {
    if (argument === '--dry-run') {
      options.dryRun = true;
      continue;
    }
    if (argument === '--confirm-demo-seeding') {
      options.confirmed = true;
      continue;
    }
    const match = argument.match(/^--project=(.*)$/);
    if (match) {
      options.project = match[1].trim();
      continue;
    }
    throw new Error('Use --project=ali-mchele and either --dry-run or --confirm-demo-seeding.');
  }

  if (options.project !== DEMO_PROJECT_ID) {
    throw new Error(`Refusing to seed demo data outside Firebase project "${DEMO_PROJECT_ID}".`);
  }
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('This script seeds the live Firebase project only; use the emulator seed for local tests.');
  }
  if (!options.dryRun && !options.confirmed) {
    throw new Error('Writes require --confirm-demo-seeding. Use --dry-run to inspect without writing.');
  }
  return options;
}

async function verifiedDemoAccounts(auth, firestore) {
  return Promise.all(DEMO_ACCOUNTS.map(async (account) => {
    let user;
    try {
      user = await auth.getUserByEmail(account.email);
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        throw new Error(`Demo account ${account.email} is missing; provision the demo accounts first.`);
      }
      throw error;
    }

    const profile = await firestore.collection('users').doc(user.uid).get();
    if (user.customClaims?.aliMcheleDemo !== true
      || !profile.exists
      || profile.data().uid !== user.uid
      || profile.data().email !== account.email
      || profile.data().role !== account.role
      || profile.data().isTestData !== true) {
      throw new Error(`Demo account ${account.email} failed test-profile verification; no data was seeded.`);
    }
    return { ...account, uid: user.uid };
  }));
}

async function verifyDemoDocumentPaths(firestore, accounts) {
  const customerRefs = accounts
    .filter((account) => account.role === 'customer')
    .map((account) => firestore.collection('customers').doc(account.uid));
  const records = demoDocumentRefs.map(([collectionName, id]) => firestore.collection(collectionName).doc(id));
  const snapshots = await firestore.getAll(...records, ...customerRefs);
  const unsafe = snapshots.filter((snapshot) => snapshot.exists && snapshot.data().isTestData !== true);
  if (unsafe.length) {
    throw new Error(
      `Refusing to overwrite non-demo data at ${unsafe.map((snapshot) => snapshot.ref.path).join(', ')}.`
    );
  }
  return snapshots.filter((snapshot) => snapshot.exists).length;
}

async function seedLiveDemoData(options) {
  const app = initializeApp({
    credential: applicationDefault(),
    projectId: options.project
  }, `ali-mchele-demo-data-${Date.now()}`);
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  try {
    const accounts = await verifiedDemoAccounts(auth, firestore);
    const existingDemoDocuments = await verifyDemoDocumentPaths(firestore, accounts);
    if (options.dryRun) {
      console.log(JSON.stringify({
        dryRun: true,
        projectId: options.project,
        accountsVerified: accounts.length,
        existingDemoDocuments,
        products: demoProductIds.length,
        sampleOrders: 5,
        posTransactions: 2,
        warning: 'All seeded records are TEST DATA and excluded from business financial reports.'
      }, null, 2));
      return;
    }

    const seeded = await seedDemoData(firestore, accounts);
    console.log(JSON.stringify({
      projectId: options.project,
      ...seeded,
      note: 'All seeded records are TEST DATA and excluded from business financial reports.'
    }, null, 2));
  } finally {
    await app.delete();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await seedLiveDemoData(parseArgs(process.argv.slice(2)));
  } catch (error) {
    console.error(`Demo data seeding failed: ${error.message}`);
    process.exitCode = 1;
  }
}
