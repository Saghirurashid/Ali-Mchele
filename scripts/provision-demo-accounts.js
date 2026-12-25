import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { DEMO_ACCOUNTS, DEMO_PROJECT_ID } from './demo-accounts.js';

function parseArgs(argv) {
  const options = { dryRun: false, confirmed: false };
  for (const argument of argv) {
    if (argument === '--dry-run') {
      options.dryRun = true;
      continue;
    }
    if (argument === '--confirm-demo-provisioning') {
      options.confirmed = true;
      continue;
    }
    const match = argument.match(/^--project=(.*)$/);
    if (match) {
      options.project = match[1].trim();
      continue;
    }
    throw new Error('Use --project=ali-mchele and either --dry-run or --confirm-demo-provisioning.');
  }

  if (options.project !== DEMO_PROJECT_ID) {
    throw new Error(`Refusing to provision demo users outside Firebase project "${DEMO_PROJECT_ID}".`);
  }
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('This script provisions the live Firebase project only; use the emulator seed for local tests.');
  }
  if (!options.dryRun && !options.confirmed) {
    throw new Error('Writes require --confirm-demo-provisioning. Use --dry-run to inspect without writing.');
  }
  return options;
}

function readPasswords() {
  let passwords;
  try {
    passwords = JSON.parse(process.env.ALI_MCHELE_DEMO_PASSWORDS || '');
  } catch {
    throw new Error('Set ALI_MCHELE_DEMO_PASSWORDS to a JSON object mapping every demo email to its temporary password.');
  }
  if (!passwords || typeof passwords !== 'object' || Array.isArray(passwords)) {
    throw new Error('ALI_MCHELE_DEMO_PASSWORDS must be a JSON object keyed by demo email.');
  }

  for (const account of DEMO_ACCOUNTS) {
    const password = passwords[account.email];
    if (typeof password !== 'string' || password.length < 16) {
      throw new Error(`Provide a unique temporary password of at least 16 characters for ${account.email}.`);
    }
  }
  return passwords;
}

function matchingDemoProfile(snapshot, account, uid) {
  if (!snapshot.exists) return false;
  const profile = snapshot.data();
  return profile.uid === uid
    && profile.email === account.email
    && profile.role === account.role
    && profile.isTestData === true;
}

function profileData(account, uid) {
  return {
    uid,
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
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp()
  };
}

async function provisionDemoAccounts(options) {
  const app = initializeApp({
    credential: applicationDefault(),
    projectId: options.project
  }, `ali-mchele-demo-provision-${Date.now()}`);
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  try {
    const passwords = options.dryRun ? {} : readPasswords();
    const existing = await Promise.all(DEMO_ACCOUNTS.map(async (account) => {
      try {
        const user = await auth.getUserByEmail(account.email);
        const profile = await firestore.collection('users').doc(user.uid).get();
        if (user.customClaims?.aliMcheleDemo !== true
          || (profile.exists && !matchingDemoProfile(profile, account, user.uid))) {
          throw new Error(
            `Refusing to change existing Auth/profile data for ${account.email}; no accounts were provisioned.`
          );
        }
        return { account, user, profile };
      } catch (error) {
        if (error.code === 'auth/user-not-found') return { account, user: null, profile: null };
        throw error;
      }
    }));

    const alreadyProvisioned = existing.filter(({ user, profile }) => user && profile?.exists).length;
    const toProvision = existing.filter(({ user, profile }) => !user || !profile?.exists).length;
    if (options.dryRun) {
      console.log(JSON.stringify({
        dryRun: true,
        projectId: options.project,
        accounts: DEMO_ACCOUNTS.map(({ email, role }) => ({ email, role })),
        alreadyProvisioned,
        toProvision
      }, null, 2));
      return;
    }

    for (const entry of existing) {
      const { account } = entry;
      let user = entry.user;
      if (!user) {
        user = await auth.createUser({
          email: account.email,
          password: passwords[account.email],
          displayName: account.name,
          emailVerified: false,
          disabled: false
        });
        await auth.setCustomUserClaims(user.uid, { ...user.customClaims, aliMcheleDemo: true });
      }

      if (!entry.profile?.exists) {
        const batch = firestore.batch();
        const profile = profileData(account, user.uid);
        batch.set(firestore.collection('users').doc(user.uid), profile);
        if (account.role === 'customer') {
          batch.set(firestore.collection('customers').doc(user.uid), profile);
        }
        await batch.commit();
      }
      console.log(`Provisioned ${account.email} (${account.role})`);
    }
    console.log('Demo accounts are test-only and are not linked to seeded sales or business reports.');
  } finally {
    await app.delete();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArgs(process.argv.slice(2));
    await provisionDemoAccounts(options);
  } catch (error) {
    console.error(`Demo account provisioning failed: ${error.message}`);
    process.exitCode = 1;
  }
}
