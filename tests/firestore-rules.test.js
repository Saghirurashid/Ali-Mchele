import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { TEST_ACCOUNTS, TEST_PROJECT_ID } from '../scripts/test-accounts.js';

const adminApp = initializeApp({ projectId: TEST_PROJECT_ID }, `ali-mchele-rules-${Date.now()}`);
const adminAuth = getAuth(adminApp);
const fixtureTime = Timestamp.fromDate(new Date('2026-01-01T00:00:00.000Z'));

let testEnvironment;
let userIds;

async function seedFirestore() {
  await testEnvironment.clearFirestore();
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore();
    for (const account of TEST_ACCOUNTS) {
      const user = await adminAuth.getUserByEmail(account.email);
      userIds[account.role] = user.uid;
      await setDoc(doc(database, 'users', user.uid), {
        uid: user.uid,
        email: account.email,
        name: account.name,
        role: account.role,
        createdAt: fixtureTime
      });
    }

    await setDoc(doc(database, 'products', 'rice'), {
      name: { sw: 'Mchele', en: 'Rice' },
      pricePerKg: 2000,
      stockKg: 100,
      available: true,
      createdAt: fixtureTime
    });
    await setDoc(doc(database, 'productCosts', 'rice'), { costPerKg: 1300 });
    await setDoc(doc(database, 'orders', 'customer-order'), {
      customerUid: userIds.customer,
      productId: 'rice',
      status: 'delivered',
      source: 'online',
      quantityKg: 1,
      unitPrice: 2000,
      total: 2000,
      unitCostPerKg: 1300,
      createdAt: fixtureTime
    });
    await setDoc(doc(database, 'orders', 'another-customer-order'), {
      customerUid: 'not-the-customer',
      productId: 'rice',
      status: 'pending',
      source: 'online',
      quantityKg: 1,
      unitPrice: 2000,
      total: 2000,
      unitCostPerKg: null,
      createdAt: fixtureTime
    });
    await setDoc(doc(database, 'orders', 'seller-assigned-order'), {
      customerUid: 'not-the-customer',
      sellerUid: userIds.seller,
      productId: 'rice',
      status: 'confirmed',
      source: 'online',
      quantityKg: 1,
      unitPrice: 2000,
      total: 2000,
      unitCostPerKg: null,
      createdAt: fixtureTime
    });
    await setDoc(doc(database, 'expenses', 'expense-1'), { amount: 1000, title: 'Test expense' });
    await setDoc(doc(database, 'auditLogs', 'log-1'), { action: 'test.seeded' });
    await setDoc(doc(database, 'customers', userIds.customer), { email: TEST_ACCOUNTS[0].email });
    await setDoc(doc(database, 'settings', 'business'), {
      businessName: 'ALI MCHELE',
      whatsappNumber: '255686347490'
    });
    await setDoc(doc(database, 'posSales', 'payment-test'), {
      receiptRef: 'POS-PAYMENT-TEST',
      soldBy: userIds.seller,
      source: 'pos',
      paymentStatus: 'unconfirmed',
      productId: 'rice',
      quantityKg: 1,
      unitPrice: 2000,
      total: 2000
    });
  });
}

function roleDb(role) {
  return testEnvironment.authenticatedContext(userIds[role]).firestore();
}

describe('Firestore role-based security rules', () => {
  beforeAll(async () => {
    const rules = await readFile(resolve('firestore.rules'), 'utf8');
    testEnvironment = await initializeTestEnvironment({
      projectId: TEST_PROJECT_ID,
      firestore: { host: '127.0.0.1', port: 8080, rules }
    });
    userIds = {};
  });

  beforeEach(seedFirestore);

  afterAll(async () => {
    await testEnvironment?.cleanup();
    await adminApp.delete();
  });

  it('lets customers read public products and only their own orders', async () => {
    const database = roleDb('customer');
    await assertSucceeds(getDoc(doc(database, 'products', 'rice')));
    await assertSucceeds(getDoc(doc(database, 'orders', 'customer-order')));
    await assertFails(getDoc(doc(database, 'orders', 'another-customer-order')));
    const ownOrders = query(
      collection(database, 'orders'),
      where('customerUid', '==', userIds.customer),
      orderBy('createdAt', 'desc')
    );
    await assertSucceeds(getDocs(ownOrders));
    await assertFails(getDoc(doc(database, 'productCosts', 'rice')));
    await assertFails(getDoc(doc(database, 'expenses', 'expense-1')));
  });

  it('limits customer profile reads and edits to their own documents', async () => {
    const database = roleDb('customer');
    await assertSucceeds(getDoc(doc(database, 'users', userIds.customer)));
    await assertSucceeds(getDoc(doc(database, 'customers', userIds.customer)));
    await assertFails(getDoc(doc(database, 'users', userIds.manager)));
    await assertFails(getDoc(doc(database, 'customers', userIds.manager)));
    await assertSucceeds(updateDoc(doc(database, 'users', userIds.customer), { region: 'Dodoma' }));
    await assertSucceeds(updateDoc(doc(database, 'customers', userIds.customer), { region: 'Dodoma' }));
    await assertFails(updateDoc(doc(database, 'users', userIds.manager), { region: 'Dodoma' }));
  });

  it('prevents customers from assigning themselves staff roles', async () => {
    const database = roleDb('customer');
    await assertFails(updateDoc(doc(database, 'users', userIds.customer), { role: 'director' }));
    await assertFails(setDoc(doc(database, 'users', 'forged-manager'), { role: 'manager' }));
  });

  it('lets managers operate but denies Director-only records and role changes', async () => {
    const database = roleDb('manager');
    await assertSucceeds(getDoc(doc(database, 'orders', 'customer-order')));
    await assertSucceeds(getDoc(doc(database, 'customers', userIds.customer)));
    await assertSucceeds(getDoc(doc(database, 'productCosts', 'rice')));
    await assertFails(getDoc(doc(database, 'expenses', 'expense-1')));
    await assertFails(getDoc(doc(database, 'auditLogs', 'log-1')));
    await assertFails(updateDoc(doc(database, 'users', userIds.customer), { role: 'manager' }));
  });

  it('lets Directors read expenses and change roles', async () => {
    const database = roleDb('director');
    await assertSucceeds(getDoc(doc(database, 'expenses', 'expense-1')));
    await assertSucceeds(getDoc(doc(database, 'auditLogs', 'log-1')));
    await assertSucceeds(updateDoc(doc(database, 'users', userIds.customer), { role: 'manager' }));
  });

  it('lets only Directors change public business settings', async () => {
    await assertFails(updateDoc(doc(roleDb('manager'), 'settings', 'business'), {
      whatsappNumber: '255700000009'
    }));
    await assertSucceeds(updateDoc(doc(roleDb('director'), 'settings', 'business'), {
      whatsappNumber: '255700000009'
    }));
  });

  it('limits Sellers to assigned orders and denies financial and product-management access', async () => {
    const database = roleDb('seller');
    await assertSucceeds(getDoc(doc(database, 'orders', 'seller-assigned-order')));
    await assertFails(getDoc(doc(database, 'orders', 'another-customer-order')));
    await assertSucceeds(getDocs(query(
      collection(database, 'orders'),
      where('sellerUid', '==', userIds.seller)
    )));
    await assertFails(getDoc(doc(database, 'productCosts', 'rice')));
    await assertFails(getDoc(doc(database, 'expenses', 'expense-1')));
    await assertFails(updateDoc(doc(database, 'products', 'rice'), { pricePerKg: 1 }));
    await assertSucceeds(updateDoc(doc(database, 'orders', 'seller-assigned-order'), { status: 'processing' }));
    await assertFails(updateDoc(doc(database, 'orders', 'seller-assigned-order'), { status: 'delivered' }));
  });

  it('lets Sellers audit only a status transition on their assigned order', async () => {
    const database = roleDb('seller');
    const batch = writeBatch(database);
    batch.update(doc(database, 'orders', 'seller-assigned-order'), {
      status: 'processing',
      updatedAt: fixtureTime
    });
    batch.set(doc(database, 'auditLogs', 'seller-order-transition'), {
      action: 'order.status_changed',
      actorUid: userIds.seller,
      targetId: 'seller-assigned-order',
      from: 'confirmed',
      to: 'processing',
      createdAt: fixtureTime
    });
    await assertSucceeds(batch.commit());

    await assertFails(setDoc(doc(database, 'auditLogs', 'seller-forged-audit'), {
      action: 'order.status_changed',
      actorUid: userIds.seller,
      targetId: 'another-customer-order',
      from: 'pending',
      to: 'processing',
      createdAt: fixtureTime
    }));
  });

  it('lets Managers assign active orders only to Seller accounts', async () => {
    const database = roleDb('manager');
    await assertSucceeds(updateDoc(doc(database, 'orders', 'another-customer-order'), {
      sellerUid: userIds.seller,
      updatedAt: fixtureTime
    }));
    await assertFails(updateDoc(doc(database, 'orders', 'customer-order'), {
      sellerUid: userIds.seller,
      updatedAt: fixtureTime
    }));
  });

  it('requires Seller POS sales to match an atomic stock deduction', async () => {
    const database = roleDb('seller');
    const saleRef = doc(database, 'posSales', 'seller-pos-sale');
    const movementRef = doc(database, 'inventoryMovements', 'seller-pos-movement');
    const batch = writeBatch(database);
    batch.update(doc(database, 'products', 'rice'), {
      stockKg: 90,
      lastPosSaleId: saleRef.id,
      updatedAt: fixtureTime
    });
    batch.set(saleRef, {
      receiptRef: 'POS-TEST-001',
      source: 'pos',
      paymentStatus: 'unconfirmed',
      soldBy: userIds.seller,
      inventoryMovementId: movementRef.id,
      customerName: 'Walk-in Customer',
      phone: '',
      productId: 'rice',
      productName: { sw: 'Mchele', en: 'Rice' },
      quantityKg: 10,
      unitPrice: 2000,
      total: 20000,
      createdAt: fixtureTime,
      updatedAt: fixtureTime
    });
    batch.set(movementRef, {
      productId: 'rice',
      productName: { sw: 'Mchele', en: 'Rice' },
      direction: 'out',
      quantityKg: 10,
      reason: 'POS sale POS-TEST-001',
      actorUid: userIds.seller,
      source: 'pos',
      posSaleId: saleRef.id,
      createdAt: fixtureTime
    });
    await assertSucceeds(batch.commit());

    await assertFails(setDoc(doc(database, 'posSales', 'forged-pos-sale'), {
      receiptRef: 'POS-TEST-002',
      source: 'pos',
      paymentStatus: 'confirmed',
      soldBy: userIds.seller,
      customerName: 'Walk-in Customer',
      phone: '',
      productId: 'rice',
      quantityKg: 1,
      unitPrice: 2000,
      total: 2000,
      createdAt: fixtureTime
    }));
  });

  it('lets only staff confirm a recorded POS payment', async () => {
    await assertFails(updateDoc(doc(roleDb('seller'), 'posSales', 'payment-test'), {
      paymentStatus: 'confirmed'
    }));
    await assertSucceeds(updateDoc(doc(roleDb('manager'), 'posSales', 'payment-test'), {
      paymentStatus: 'confirmed'
    }));
  });

  it('validates guest online orders against the public product price', async () => {
    const database = testEnvironment.unauthenticatedContext().firestore();
    await assertSucceeds(setDoc(doc(database, 'orders', 'valid-guest-order'), {
      source: 'online',
      status: 'pending',
      productId: 'rice',
      customerUid: null,
      quantityKg: 5,
      unitPrice: 2000,
      unitCostPerKg: null,
      total: 10000,
      createdAt: fixtureTime
    }));
    await assertFails(setDoc(doc(database, 'orders', 'invalid-guest-order'), {
      source: 'online',
      status: 'pending',
      productId: 'rice',
      customerUid: null,
      quantityKg: 5,
      unitPrice: 1,
      unitCostPerKg: null,
      total: 5,
      createdAt: fixtureTime
    }));
  });

  it('requires signed-in customers to complete their delivery profile before ordering', async () => {
    const database = roleDb('customer');
    const order = {
      source: 'online',
      status: 'pending',
      productId: 'rice',
      customerUid: userIds.customer,
      customerName: TEST_ACCOUNTS[0].name,
      phone: TEST_ACCOUNTS[0].phone,
      quantityKg: 2,
      unitPrice: 2000,
      unitCostPerKg: null,
      total: 4000,
      createdAt: fixtureTime
    };
    await assertFails(setDoc(doc(database, 'orders', 'incomplete-profile-order'), order));

    await updateDoc(doc(database, 'users', userIds.customer), {
      phone: TEST_ACCOUNTS[0].phone,
      region: 'Dodoma',
      district: 'Dodoma Urban',
      ward: 'Kikuyu',
      street: 'Mlimwa C'
    });
    await assertSucceeds(setDoc(doc(database, 'orders', 'complete-profile-order'), order));
  });

  it('requires manual orders to deduct stock atomically', async () => {
    const database = roleDb('manager');
    const batch = writeBatch(database);
    batch.update(doc(database, 'products', 'rice'), { stockKg: 90 });
    batch.set(doc(database, 'orders', 'valid-manual-order'), {
      source: 'manual',
      status: 'pending',
      productId: 'rice',
      customerName: 'Walk-in Customer',
      phone: '+255700000009',
      quantityKg: 10,
      unitPrice: 2000,
      unitCostPerKg: 1300,
      total: 20000,
      createdBy: userIds.manager,
      createdAt: fixtureTime,
      updatedAt: fixtureTime
    });
    await assertSucceeds(batch.commit());

    const invalidBatch = writeBatch(database);
    invalidBatch.set(doc(database, 'orders', 'stock-not-deducted'), {
      source: 'manual',
      status: 'pending',
      productId: 'rice',
      customerName: 'Walk-in Customer',
      phone: '+255700000009',
      quantityKg: 10,
      unitPrice: 2000,
      unitCostPerKg: 1300,
      total: 20000,
      createdBy: userIds.manager,
      createdAt: fixtureTime,
      updatedAt: fixtureTime
    });
    await assertFails(invalidBatch.commit());
  });

  it('requires stock deduction and cost snapshot when an online order is confirmed', async () => {
    const database = roleDb('manager');
    const orderRef = doc(database, 'orders', 'another-customer-order');
    const batch = writeBatch(database);
    batch.update(doc(database, 'products', 'rice'), { stockKg: 99 });
    batch.update(orderRef, {
      status: 'confirmed',
      unitCostPerKg: 1300,
      updatedAt: fixtureTime
    });
    await assertSucceeds(batch.commit());

    const secondOrderRef = doc(database, 'orders', 'online-order-without-stock-change');
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'orders', 'online-order-without-stock-change'), {
        customerUid: 'not-the-customer',
        productId: 'rice',
        status: 'pending',
        source: 'online',
        quantityKg: 1,
        unitPrice: 2000,
        total: 2000,
        unitCostPerKg: null,
        createdAt: fixtureTime
      });
    });
    await assertFails(updateDoc(secondOrderRef, { status: 'confirmed', unitCostPerKg: 1300 }));
  });
});
