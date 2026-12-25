// @vitest-environment jsdom
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import App from '../src/App';
import { AppProvider } from '../src/context/AppContext';
import { auth, db, firebaseReady } from '../src/lib/firebase';
import { TEST_ACCOUNTS } from '../scripts/test-accounts';

const { signInWithPopupMock } = vi.hoisted(() => ({ signInWithPopupMock: vi.fn() }));
vi.mock('firebase/auth', async (importOriginal) => {
  const firebaseAuth = await importOriginal();
  return { ...firebaseAuth, signInWithPopup: signInWithPopupMock };
});

const adminApp = initializeApp({ projectId: 'demo-ali-mchele' }, `customer-dashboard-test-${Date.now()}`);
const adminDb = getFirestore(adminApp);

function renderApp(initialPath, language = 'en') {
  localStorage.setItem('ali-lang', language);
  return render(
    <AppProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <App />
        <CurrentLocation />
      </MemoryRouter>
    </AppProvider>
  );
}

function CurrentLocation() {
  const { pathname } = useLocation();
  return <output data-testid="current-location">{pathname}</output>;
}

async function loginThroughForm(account) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Email address'), account.email);
  await user.type(screen.getByLabelText('Password'), account.password);
  await user.click(screen.getByRole('button', { name: 'Login' }));
  await waitFor(() => expect(auth.currentUser?.email).toBe(account.email));
  return user;
}

describe('Firebase emulator authentication and role routes', () => {
  beforeEach(async () => {
    if (!firebaseReady) throw new Error('Tests require the .env.test Firebase emulator configuration.');
    await signOut(auth);
    localStorage.clear();
  });

  afterEach(async () => {
    cleanup();
    await signOut(auth);
    vi.restoreAllMocks();
    signInWithPopupMock.mockReset();
  });

  afterAll(async () => {
    await adminApp.delete();
  });

  it.each([
    ['Home', '/'],
    ['Products', '/products'],
    ['About Us', '/about'],
    ['Contact Us', '/contact'],
    ['Login', '/login']
  ])('navigates to %s from the mobile menu and closes it after routing', async (label, destination) => {
    renderApp('/', 'en');
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await user.click(screen.getByRole('link', { name: label }));

    await waitFor(() => {
      expect(screen.getByTestId('current-location').textContent).toBe(destination);
      expect(screen.getByRole('button', { name: 'Open menu' }).getAttribute('aria-expanded')).toBe('false');
    });
  });

  it('routes the customer Account menu item to the customer dashboard', async () => {
    renderApp('/login', 'en');
    const user = await loginThroughForm(TEST_ACCOUNTS[0]);
    await user.click(await screen.findByRole('button', { name: 'Open menu' }));
    await user.click(screen.getByRole('link', { name: 'Account' }));

    await waitFor(() => {
      expect(screen.getByTestId('current-location').textContent).toBe('/account');
      expect(screen.getByRole('button', { name: 'Open menu' }).getAttribute('aria-expanded')).toBe('false');
    });
  });

  it('registers new accounts as customers only', async () => {
    renderApp('/signup');
    const user = userEvent.setup();
    const email = `registration-${Date.now()}@alimchele.test`;

    await user.type(screen.getByLabelText('Full name'), 'Registration Test');
    await user.type(screen.getByLabelText('Phone number'), '+255700000009');
    await user.type(screen.getByLabelText('Email address'), email);
    await user.type(screen.getByLabelText('Password'), 'Register@12345');
    await user.type(screen.getByLabelText('Confirm password'), 'Register@12345');
    expect(screen.queryByLabelText(/role/i)).not.toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Sign Up' }));

    await waitFor(() => expect(auth.currentUser?.email).toBe(email));
    const profile = await getDoc(doc(db, 'users', auth.currentUser.uid));
    expect(profile.data().role).toBe('customer');
  }, 30000);

  it('opens the customer account dashboard and logs the customer out', async () => {
    renderApp('/login');
    const user = await loginThroughForm(TEST_ACCOUNTS[0]);
    expect(await screen.findByText(/Welcome back,/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(await screen.findAllByRole('link', { name: 'Login' })).toHaveLength(2);
  });

  it('creates a Google customer profile and requires delivery details', async () => {
    const email = `google-customer-${Date.now()}@alimchele.test`;
    const credential = await createUserWithEmailAndPassword(auth, email, 'Google@12345');
    await updateProfile(credential.user, {
      displayName: 'Google Test Customer',
      photoURL: 'https://example.test/google-photo.png'
    });
    signInWithPopupMock.mockResolvedValue({ user: credential.user });

    renderApp('/login');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));

    expect(await screen.findByRole('heading', { name: /Google Test Customer/ })).toBeTruthy();
    expect(await screen.findByLabelText('Phone number')).toBeTruthy();
    expect(screen.getByLabelText('Email address').readOnly).toBe(true);
    const profile = await getDoc(doc(db, 'users', credential.user.uid));
    expect(profile.data()).toMatchObject({
      name: 'Google Test Customer',
      email,
      photoURL: 'https://example.test/google-photo.png',
      role: 'customer'
    });
  });

  it.each(['manager', 'director'])('preserves an existing Google user %s role and profile', async (role) => {
    const email = `google-${role}-${Date.now()}@alimchele.test`;
    const credential = await createUserWithEmailAndPassword(auth, email, 'Google@12345');
    const existingProfile = {
      uid: credential.user.uid,
      name: `Existing ${role}`,
      email,
      phone: '+255700000001',
      photoURL: 'https://example.test/existing-photo.png',
      role
    };
    await adminDb.collection('users').doc(credential.user.uid).set(existingProfile);
    signInWithPopupMock.mockResolvedValue({ user: credential.user });

    renderApp('/login');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeTruthy();
    const profile = await getDoc(doc(db, 'users', credential.user.uid));
    expect(profile.data()).toMatchObject(existingProfile);
  });

  it('saves customer profile edits and unlocks the dashboard', async () => {
    renderApp('/login');
    const user = await loginThroughForm(TEST_ACCOUNTS[0]);
    await screen.findByLabelText('Region');
    for (const [label, value] of [
      ['Region', 'Dodoma'],
      ['District', 'Dodoma Urban'],
      ['Ward', 'Kikuyu'],
      ['Street / delivery location', 'Mlimwa C']
    ]) {
      await user.type(screen.getByLabelText(label), value);
    }
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Your profile is complete.')).toBeTruthy();
    const profile = await getDoc(doc(db, 'users', auth.currentUser.uid));
    expect(profile.data()).toMatchObject({
      phone: TEST_ACCOUNTS[0].phone,
      region: 'Dodoma',
      district: 'Dodoma Urban',
      ward: 'Kikuyu',
      street: 'Mlimwa C'
    });
  });

  it('shows only the signed-in customer’s Firestore order history', async () => {
    await signInWithEmailAndPassword(auth, TEST_ACCOUNTS[0].email, TEST_ACCOUNTS[0].password);
    const ownUid = auth.currentUser.uid;
    const suffix = Date.now().toString();
    const createdAt = new Date();
    await adminDb.collection('users').doc(ownUid).set({
      region: 'Dodoma',
      district: 'Dodoma Urban',
      ward: 'Kikuyu',
      street: 'Mlimwa C'
    }, { merge: true });
    await adminDb.collection('orders').doc(`customer-order-${suffix}`).set({
      customerUid: ownUid,
      orderRef: `AM-${suffix}`,
      productName: { sw: 'Mchele wa Dodoma', en: 'Dodoma Rice' },
      quantityKg: 8,
      total: 24000,
      status: 'confirmed',
      createdAt
    });
    await adminDb.collection('orders').doc(`other-customer-order-${suffix}`).set({
      customerUid: 'not-this-customer',
      orderRef: `PRIVATE-${suffix}`,
      productName: 'Private order',
      quantityKg: 1,
      total: 1,
      status: 'pending',
      createdAt
    });
    await signOut(auth);

    renderApp('/login');
    const user = await loginThroughForm(TEST_ACCOUNTS[0]);
    await user.click(await screen.findByRole('button', { name: 'My orders' }));

    expect(await screen.findByText(`AM-${suffix}`)).toBeTruthy();
    expect(screen.getByText('Dodoma Rice')).toBeTruthy();
    expect(screen.getByText('8 kg')).toBeTruthy();
    expect(screen.queryByText(`PRIVATE-${suffix}`)).toBeNull();
  });

  it('switches customer dashboard language between English and Kiswahili', async () => {
    renderApp('/login');
    const user = await loginThroughForm(TEST_ACCOUNTS[0]);
    await user.click(await screen.findByRole('button', { name: 'My profile' }));
    await user.click(await screen.findByRole('button', { name: 'Kiswahili' }));

    expect(await screen.findByRole('heading', { name: /Karibu tena/ })).toBeTruthy();
    expect(screen.getByLabelText('Namba ya simu')).toBeTruthy();
  });

  it('opens the manager dashboard without Director-only links', async () => {
    renderApp('/login');
    await loginThroughForm(TEST_ACCOUNTS[1]);
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeTruthy();
    expect(screen.getByText('Manager')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Team access' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Audit log' })).toBeNull();
  });

  it('lets a Seller record a POS sale without confirming payment automatically', async () => {
    const productId = `seller-pos-${Date.now()}`;
    const customerName = `POS Customer ${Date.now()}`;
    await adminDb.collection('products').doc(productId).set({
      name: { sw: 'Mchele wa Jaribio', en: 'POS Test Rice' },
      pricePerKg: 2500,
      stockKg: 20,
      available: true,
      category: 'Test',
      createdAt: new Date()
    });

    renderApp('/login');
    const user = await loginThroughForm(TEST_ACCOUNTS[3]);
    expect(await screen.findByRole('heading', { name: 'Seller Dashboard' })).toBeTruthy();
    await user.click(screen.getByRole('link', { name: 'Point of Sale' }));
    await user.click(await screen.findByRole('button', { name: /POS Test Rice/ }));
    await user.type(screen.getByLabelText('Full name'), customerName);
    await user.click(screen.getByRole('button', { name: 'Save sale' }));

    expect(await screen.findByText('Payment status: Unconfirmed')).toBeTruthy();
    const product = await adminDb.collection('products').doc(productId).get();
    expect(product.data().stockKg).toBe(19);
    const sales = await adminDb.collection('posSales').where('customerName', '==', customerName).get();
    expect(sales.size).toBe(1);
    expect(sales.docs[0].data()).toMatchObject({
      soldBy: auth.currentUser.uid,
      source: 'pos',
      paymentStatus: 'unconfirmed',
      total: 2500,
      quantityKg: 1
    });
  }, 30000);

  it('opens Director role management for Directors', async () => {
    renderApp('/login');
    const user = await loginThroughForm(TEST_ACCOUNTS[2]);
    await user.click(await screen.findByRole('link', { name: 'Team access' }));
    expect(await screen.findByRole('heading', { name: /Team access/ })).toBeTruthy();
  });

  it('shows localized credential errors in Kiswahili', async () => {
    renderApp('/login', 'sw');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Barua pepe'), TEST_ACCOUNTS[2].email);
    await user.type(screen.getByLabelText('Nenosiri'), 'WrongPassword@123');
    await user.click(screen.getByRole('button', { name: 'Ingia' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Barua pepe au nenosiri si sahihi.');
  });

  it('does not treat an account without a Firestore role profile as a customer', async () => {
    await createUserWithEmailAndPassword(auth, `missing-profile-${Date.now()}@alimchele.test`, 'MissingProfile@123');
    renderApp('/admin');
    expect((await screen.findByRole('alert')).textContent).toContain('Firestore role profile is missing');
  });

  it('blocks customers and managers from Director-only routes', async () => {
    for (const account of [TEST_ACCOUNTS[0], TEST_ACCOUNTS[1]]) {
      await signInWithEmailAndPassword(auth, account.email, account.password);
      renderApp('/admin/team');
      await waitFor(() => expect(screen.queryByRole('heading', { name: /Team access/ })).toBeNull());
      cleanup();
      await signOut(auth);
    }
  });
});
