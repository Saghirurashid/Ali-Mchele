import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  where,
  writeBatch
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

function requireDb() {
  if (!db) throw new Error('Firebase is not configured. Add the required VITE_FIREBASE_* values.');
  return db;
}

function positiveQuantity(value) {
  const quantity = Number(value);
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error('Quantity must be a positive whole number of kilograms.');
  }
  return quantity;
}

async function listAllByCreatedAt(collectionName) {
  const database = requireDb();
  const records = [];
  let cursor = null;
  let page;
  do {
    const baseQuery = query(collection(database, collectionName), orderBy('createdAt', 'desc'), limit(250));
    page = await getDocs(cursor ? query(baseQuery, startAfter(cursor)) : baseQuery);
    records.push(...page.docs.map((item) => ({ id: item.id, ...item.data() })));
    cursor = page.docs[page.docs.length - 1];
  } while (page.size === 250);
  return records;
}

export async function listProducts() {
  const database = requireDb();
  const snapshot = await getDocs(query(collection(database, 'products'), orderBy('createdAt', 'desc')));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function getProductCost(productId) {
  const database = requireDb();
  const snapshot = await getDoc(doc(database, 'productCosts', productId));
  return snapshot.exists() ? snapshot.data().costPerKg : '';
}

export async function saveProduct(data, id, actorUid = auth?.currentUser?.uid) {
  const database = requireDb();
  const pricePerKg = Number(data.pricePerKg);
  const costPerKg = Number(data.costPerKg);
  const stockKg = Number(data.stockKg);
  if (!data.name?.sw?.trim() || !data.name?.en?.trim()) {
    throw new Error('Enter product names in both Kiswahili and English.');
  }
  if (!Number.isSafeInteger(pricePerKg) || pricePerKg < 0) {
    throw new Error('Price must be a non-negative whole number of TZS.');
  }
  if (!Number.isSafeInteger(stockKg) || stockKg < 0) {
    throw new Error('Stock must be a non-negative whole number of kilograms.');
  }
  if (!Number.isSafeInteger(costPerKg) || costPerKg < 0) {
    throw new Error('Cost per kilogram must be a non-negative whole number of TZS.');
  }

  if (!actorUid) throw new Error('You must be signed in to manage products.');
  const productRef = id ? doc(database, 'products', id) : doc(collection(database, 'products'));
  const costRef = doc(database, 'productCosts', productRef.id);
  const auditRef = doc(collection(database, 'auditLogs'));
  const batch = writeBatch(database);
  const { costPerKg: _costPerKg, id: _id, stockKg: _stockKg, ...publicData } = data;
  batch.set(productRef, {
    ...publicData,
    pricePerKg,
    ...(id ? {} : { stockKg, createdAt: serverTimestamp() }),
    updatedAt: serverTimestamp()
  }, { merge: Boolean(id) });
  batch.set(costRef, { costPerKg, updatedAt: serverTimestamp() }, { merge: true });
  batch.set(auditRef, {
    action: id ? 'product.updated' : 'product.created',
    actorUid,
    targetId: productRef.id,
    ...(!id ? { initialStockKg: stockKg } : {}),
    createdAt: serverTimestamp()
  });
  if (!id && stockKg > 0) {
    batch.set(doc(collection(database, 'inventoryMovements')), {
      productId: productRef.id,
      productName: data.name,
      direction: 'in',
      quantityKg: stockKg,
      reason: 'Initial stock',
      actorUid,
      createdAt: serverTimestamp()
    });
  }
  await batch.commit();
  return productRef.id;
}

export async function removeProduct(id, actorUid = auth?.currentUser?.uid) {
  const database = requireDb();
  if (!actorUid) throw new Error('You must be signed in to manage products.');
  const batch = writeBatch(database);
  batch.delete(doc(database, 'products', id));
  batch.delete(doc(database, 'productCosts', id));
  batch.set(doc(collection(database, 'auditLogs')), {
    action: 'product.deleted',
    actorUid,
    targetId: id,
    createdAt: serverTimestamp()
  });
  await batch.commit();
}

export async function listOrders() {
  const database = requireDb();
  const snapshot = await getDocs(query(collection(database, 'orders'), orderBy('createdAt', 'desc'), limit(250)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function listAllOrders() {
  return listAllByCreatedAt('orders');
}

export async function listCustomerOrders(uid) {
  const database = requireDb();
  if (!uid || auth?.currentUser?.uid !== uid) {
    throw new Error('You can only view orders belonging to your signed-in account.');
  }
  const snapshot = await getDocs(query(
    collection(database, 'orders'),
    where('customerUid', '==', uid),
    orderBy('createdAt', 'desc')
  ));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function ensureGoogleCustomerProfile(firebaseUser) {
  const database = requireDb();
  if (!firebaseUser?.uid || auth?.currentUser?.uid !== firebaseUser.uid) {
    throw new Error('Google sign-in did not return the active customer account.');
  }

  const userRef = doc(database, 'users', firebaseUser.uid);
  const snapshot = await getDoc(userRef);
  if (snapshot.exists()) return snapshot.data();

  const customerProfile = {
    uid: firebaseUser.uid,
    name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || '',
    email: firebaseUser.email || '',
    phone: '',
    region: '',
    district: '',
    ward: '',
    street: '',
    photoURL: firebaseUser.photoURL || '',
    favoriteProductIds: [],
    role: 'customer',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  const batch = writeBatch(database);
  batch.set(userRef, customerProfile);
  batch.set(doc(database, 'customers', firebaseUser.uid), customerProfile, { merge: true });
  await batch.commit();
  return customerProfile;
}

export async function saveCustomerProfile(uid, data) {
  const database = requireDb();
  const currentUser = auth?.currentUser;
  if (!uid || currentUser?.uid !== uid) {
    throw new Error('You can only update your own customer profile.');
  }

  const profile = {
    name: String(data.name || '').trim(),
    email: currentUser.email || '',
    phone: String(data.phone || '').trim(),
    region: String(data.region || '').trim(),
    district: String(data.district || '').trim(),
    ward: String(data.ward || '').trim(),
    street: String(data.street || '').trim(),
    photoURL: String(data.photoURL || '').trim()
  };
  if (!profile.name || !profile.phone || !profile.region || !profile.district || !profile.ward || !profile.street) {
    throw new Error('Enter your name, phone number, region, district, ward, and delivery location.');
  }
  if (profile.photoURL && !profile.photoURL.startsWith('https://')) {
    throw new Error('Profile photo URL must use HTTPS.');
  }

  const batch = writeBatch(database);
  const updates = { ...profile, updatedAt: serverTimestamp() };
  batch.set(doc(database, 'users', uid), updates, { merge: true });
  batch.set(doc(database, 'customers', uid), { uid, ...updates }, { merge: true });
  await batch.commit();
}

export async function updateCustomerFavorites(uid, favoriteProductIds) {
  const database = requireDb();
  if (!uid || auth?.currentUser?.uid !== uid) {
    throw new Error('You can only update favorites for your signed-in account.');
  }
  if (!Array.isArray(favoriteProductIds) || favoriteProductIds.some((id) => typeof id !== 'string')) {
    throw new Error('Favorite products are invalid.');
  }
  const uniqueIds = [...new Set(favoriteProductIds)];
  const batch = writeBatch(database);
  const update = { favoriteProductIds: uniqueIds, updatedAt: serverTimestamp() };
  batch.set(doc(database, 'users', uid), update, { merge: true });
  batch.set(doc(database, 'customers', uid), { uid, ...update }, { merge: true });
  await batch.commit();
}

const allowedTransitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['ready', 'cancelled'],
  ready: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: []
};

export async function changeOrderStatus(id, status, actorUid) {
  const database = requireDb();
  if (!actorUid) throw new Error('You must be signed in to update orders.');
  const orderRef = doc(database, 'orders', id);
  await runTransaction(database, async (transaction) => {
    const snapshot = await transaction.get(orderRef);
    if (!snapshot.exists()) throw new Error('Order not found.');
    const order = snapshot.data();
    let orderUpdates = { status, updatedAt: serverTimestamp() };
    if (!allowedTransitions[order.status]?.includes(status)) {
      throw new Error(`Cannot change an order from ${order.status} to ${status}.`);
    }

    if (status === 'confirmed' && order.source === 'online' && order.productId) {
      const productRef = doc(database, 'products', order.productId);
      const costRef = doc(database, 'productCosts', order.productId);
      const productSnapshot = await transaction.get(productRef);
      const costSnapshot = await transaction.get(costRef);
      if (!productSnapshot.exists()) throw new Error('Product not found.');
      const stockKg = Number(productSnapshot.data().stockKg || 0);
      const quantityKg = positiveQuantity(order.quantityKg);
      if (stockKg < quantityKg) throw new Error('There is not enough stock to confirm this order.');
      transaction.update(productRef, { stockKg: stockKg - quantityKg, updatedAt: serverTimestamp() });
      transaction.set(doc(collection(database, 'inventoryMovements')), {
        productId: order.productId,
        productName: order.productName,
        direction: 'out',
        quantityKg,
        reason: `Online order ${order.orderRef || id}`,
        orderId: id,
        actorUid,
        createdAt: serverTimestamp()
      });
      orderUpdates = {
        ...orderUpdates,
        unitCostPerKg: costSnapshot.exists() ? costSnapshot.data().costPerKg : null
      };
    }

    transaction.update(orderRef, orderUpdates);
    transaction.set(doc(collection(database, 'auditLogs')), {
      action: 'order.status_changed',
      actorUid,
      targetId: id,
      from: order.status,
      to: status,
      createdAt: serverTimestamp()
    });
  });
}

export async function createManualOrder(data) {
  const database = requireDb();
  if (!data.createdBy) throw new Error('You must be signed in to create a manual order.');
  const quantityKg = positiveQuantity(data.quantityKg);
  const productRef = doc(database, 'products', data.productId);
  const costRef = doc(database, 'productCosts', data.productId);
  const orderRef = doc(collection(database, 'orders'));

  await runTransaction(database, async (transaction) => {
    const snapshot = await transaction.get(productRef);
    const costSnapshot = await transaction.get(costRef);
    if (!snapshot.exists()) throw new Error('Product not found.');
    const product = snapshot.data();
    const stockKg = Number(product.stockKg || 0);
    const pricePerKg = Number(product.pricePerKg);
    const costPerKg = costSnapshot.exists()
      && Number.isSafeInteger(costSnapshot.data().costPerKg)
      && costSnapshot.data().costPerKg >= 0
      ? costSnapshot.data().costPerKg
      : null;
    if (!Number.isSafeInteger(pricePerKg) || pricePerKg < 0) throw new Error('Product price is invalid.');
    if (stockKg < quantityKg || product.available === false) {
      throw new Error('There is not enough stock or the product is unavailable.');
    }

    transaction.update(productRef, { stockKg: stockKg - quantityKg, updatedAt: serverTimestamp() });
    const total = pricePerKg * quantityKg;
    if (!Number.isSafeInteger(total)) throw new Error('Order total exceeds the supported TZS amount.');
    transaction.set(orderRef, {
      customerName: String(data.customerName).trim(),
      phone: String(data.phone).trim(),
      productId: data.productId,
      productName: product.name,
      quantityKg,
      unitPrice: pricePerKg,
      unitCostPerKg: costPerKg,
      total,
      status: 'pending',
      source: 'manual',
      createdBy: data.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    transaction.set(doc(collection(database, 'inventoryMovements')), {
      productId: data.productId,
      productName: product.name,
      direction: 'out',
      quantityKg,
      reason: 'Manual order',
      orderId: orderRef.id,
      actorUid: data.createdBy,
      createdAt: serverTimestamp()
    });
    transaction.set(doc(collection(database, 'auditLogs')), {
      action: 'order.manual_created',
      actorUid: data.createdBy,
      targetId: orderRef.id,
      createdAt: serverTimestamp()
    });
  });
  return orderRef.id;
}

export async function createOnlineOrder(data) {
  const database = requireDb();
  const quantityKg = positiveQuantity(data.quantityKg);
  const productRef = doc(database, 'products', data.productId);
  const orderRef = doc(collection(database, 'orders'));
  const orderRefCode = `AM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  let total = 0;

  await runTransaction(database, async (transaction) => {
    const snapshot = await transaction.get(productRef);
    if (!snapshot.exists()) throw new Error('Product not found.');
    const product = snapshot.data();
    const pricePerKg = Number(product.pricePerKg);
    if (!Number.isSafeInteger(pricePerKg) || pricePerKg < 0) throw new Error('Product price is invalid.');
    if (!Number.isSafeInteger(Number(product.stockKg)) || Number(product.stockKg) < quantityKg || product.available === false) {
      throw new Error('There is not enough stock or the product is unavailable.');
    }
    total = pricePerKg * quantityKg;
    if (!Number.isSafeInteger(total)) throw new Error('Order total exceeds the supported TZS amount.');
    transaction.set(orderRef, {
      ...data,
      orderRef: orderRefCode,
      quantityKg,
      customerUid: data.customerUid || null,
      productName: product.name,
      unitPrice: pricePerKg,
      unitCostPerKg: null,
      total,
      source: 'online',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  });
  return { id: orderRef.id, orderRef: orderRefCode, total };
}

export async function adjustInventory({ productId, quantityKg: rawQuantity, direction, reason, actorUid }) {
  const database = requireDb();
  if (!actorUid) throw new Error('You must be signed in to adjust stock.');
  const quantityKg = positiveQuantity(rawQuantity);
  if (!['in', 'out'].includes(direction)) throw new Error('Choose stock in or stock out.');
  if (!String(reason || '').trim()) throw new Error('Enter a reason for this stock adjustment.');
  const productRef = doc(database, 'products', productId);

  await runTransaction(database, async (transaction) => {
    const snapshot = await transaction.get(productRef);
    if (!snapshot.exists()) throw new Error('Product not found.');
    const product = snapshot.data();
    const stockKg = Number(product.stockKg || 0);
    if (direction === 'out' && stockKg < quantityKg) throw new Error('There is not enough stock for this adjustment.');
    const nextStock = direction === 'in' ? stockKg + quantityKg : stockKg - quantityKg;
    transaction.update(productRef, { stockKg: nextStock, updatedAt: serverTimestamp() });
    transaction.set(doc(collection(database, 'inventoryMovements')), {
      productId,
      productName: product.name,
      direction,
      quantityKg,
      reason: String(reason).trim(),
      actorUid,
      createdAt: serverTimestamp()
    });
    transaction.set(doc(collection(database, 'auditLogs')), {
      action: `inventory.${direction}`,
      actorUid,
      targetId: productId,
      quantityKg,
      reason: String(reason).trim(),
      createdAt: serverTimestamp()
    });
  });
}

export async function listInventoryMovements() {
  const database = requireDb();
  const snapshot = await getDocs(
    query(collection(database, 'inventoryMovements'), orderBy('createdAt', 'desc'), limit(200))
  );
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function listAuditLogs() {
  const database = requireDb();
  const snapshot = await getDocs(query(collection(database, 'auditLogs'), orderBy('createdAt', 'desc'), limit(200)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function listUsers() {
  const database = requireDb();
  const snapshot = await getDocs(query(collection(database, 'users'), orderBy('createdAt', 'desc'), limit(500)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function updateUserRole(uid, role, actorUid) {
  const database = requireDb();
  if (!actorUid) throw new Error('You must be signed in to manage user roles.');
  if (!['customer', 'manager', 'director'].includes(role)) throw new Error('Choose a valid user role.');
  const batch = writeBatch(database);
  batch.update(doc(database, 'users', uid), { role, updatedAt: serverTimestamp() });
  batch.set(doc(collection(database, 'auditLogs')), {
    action: 'user.role_changed',
    actorUid,
    targetId: uid,
    role,
    createdAt: serverTimestamp()
  });
  await batch.commit();
}

export async function listExpenses() {
  return listAllByCreatedAt('expenses');
}

export async function addExpense(data) {
  const database = requireDb();
  const amount = Number(data.amount);
  const title = String(data.title || '').trim();
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Expense must be a positive whole number of TZS.');
  if (!title) throw new Error('Enter a description for the expense.');
  if (!data.createdBy) throw new Error('You must be signed in to record an expense.');
  const expenseRef = doc(collection(database, 'expenses'));
  const batch = writeBatch(database);
  batch.set(expenseRef, {
    ...data,
    amount,
    title,
    createdAt: serverTimestamp()
  });
  batch.set(doc(collection(database, 'auditLogs')), {
    action: 'expense.created',
    actorUid: data.createdBy,
    targetId: expenseRef.id,
    createdAt: serverTimestamp()
  });
  await batch.commit();
  return expenseRef;
}

export const money = (value) => new Intl.NumberFormat('sw-TZ', {
  style: 'currency',
  currency: 'TZS',
  maximumFractionDigits: 0
}).format(Number(value || 0));

export function whatsappUrl(message) {
  const number = import.meta.env.VITE_WHATSAPP_NUMBER || '';
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
