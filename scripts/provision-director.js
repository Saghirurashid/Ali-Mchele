import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const expectedProjectId = 'ali-mchele';

function parseArgs(argv) {
  const options = { dryRun: false, confirmed: false };

  for (const argument of argv) {
    if (argument === '--dry-run') {
      options.dryRun = true;
      continue;
    }
    if (argument === '--confirm-director-provisioning') {
      options.confirmed = true;
      continue;
    }

    const match = argument.match(/^--(project|email|name|phone)=(.*)$/);
    if (!match) {
      throw new Error(
        'Use --project=ali-mchele --email=REAL_AUTH_EMAIL and either --dry-run or --confirm-director-provisioning.'
      );
    }
    options[match[1]] = match[2].trim();
  }

  if (options.project !== expectedProjectId) {
    throw new Error(`Refusing to provision a Director profile outside project "${expectedProjectId}".`);
  }
  if (!options.email || !/^[^@\s]+@[^@\s]+$/.test(options.email)) {
    throw new Error('Provide the existing Director email address from Firebase Authentication.');
  }
  if (options.email.toLowerCase().endsWith('.test')) {
    throw new Error('The .test accounts are emulator-only. Use the real production Authentication email.');
  }
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('Refusing to run against Firebase emulators; this script provisions the live project only.');
  }
  if (!options.dryRun && !options.confirmed) {
    throw new Error('A write requires --confirm-director-provisioning. Use --dry-run to inspect without writing.');
  }

  return options;
}

function existingText(value) {
  return typeof value === 'string' && value.trim() ? value : null;
}

async function provisionDirector(options) {
  const app = initializeApp({
    credential: applicationDefault(),
    projectId: options.project
  }, `ali-mchele-director-provision-${Date.now()}`);
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  try {
    const authUser = await auth.getUserByEmail(options.email);
    if (authUser.disabled) {
      throw new Error('The Firebase Authentication user is disabled; no profile was changed.');
    }

    const profileRef = firestore.collection('users').doc(authUser.uid);
    const existingSnapshot = await profileRef.get();
    const existingProfile = existingSnapshot.exists ? existingSnapshot.data() : {};

    if (options.dryRun) {
      console.log(JSON.stringify({
        dryRun: true,
        projectId: options.project,
        email: authUser.email,
        uid: authUser.uid,
        authUserExists: true,
        profileExists: existingSnapshot.exists,
        currentRole: existingProfile.role || null,
        wouldAssignRole: 'director'
      }, null, 2));
      return;
    }

    await firestore.runTransaction(async (transaction) => {
      const currentSnapshot = await transaction.get(profileRef);
      const currentProfile = currentSnapshot.exists ? currentSnapshot.data() : {};
      const profilePatch = {
        uid: authUser.uid,
        email: authUser.email || options.email,
        name: existingText(currentProfile.name)
          || existingText(options.name)
          || existingText(authUser.displayName)
          || options.email.split('@')[0],
        phone: existingText(currentProfile.phone)
          || existingText(options.phone)
          || authUser.phoneNumber
          || '',
        role: 'director'
      };

      if (!currentSnapshot.exists || !currentProfile.createdAt) {
        profilePatch.createdAt = FieldValue.serverTimestamp();
      }

      transaction.set(profileRef, profilePatch, { merge: true });
    });

    const verifiedSnapshot = await profileRef.get();
    const verifiedProfile = verifiedSnapshot.data();
    if (!verifiedSnapshot.exists
      || verifiedProfile.uid !== authUser.uid
      || verifiedProfile.role !== 'director'
      || !verifiedProfile.email
      || !verifiedProfile.name
      || typeof verifiedProfile.phone !== 'string'
      || !verifiedProfile.createdAt) {
      throw new Error('The profile write did not pass post-write verification.');
    }

    console.log(JSON.stringify({
      projectId: options.project,
      email: authUser.email,
      uid: authUser.uid,
      authUserExists: true,
      profileExists: true,
      role: verifiedProfile.role,
      fieldsVerified: ['uid', 'email', 'name', 'phone', 'role', 'createdAt']
    }, null, 2));
  } finally {
    await app.delete();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArgs(process.argv.slice(2));
    await provisionDirector(options);
  } catch (error) {
    console.error(`Director provisioning failed: ${error.message}`);
    process.exitCode = 1;
  }
}
