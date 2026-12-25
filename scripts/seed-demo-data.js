import { FieldValue } from 'firebase-admin/firestore';
import { DEMO_ACCOUNTS } from './demo-accounts.js';

const demoProducts = [
  {
    id: 'demo-kilombero',
    name: { sw: 'Mchele Kilombero', en: 'Kilombero Rice' },
    description: {
      sw: 'Mchele mweupe wenye punje ndefu, unaofaa kwa milo ya kila siku.',
      en: 'Long-grain white rice suited to everyday family meals.'
    },
    category: 'Kilombero',
    pricePerKg: 2800,
    costPerKg: 1900,
    stockKg: 360
  },
  {
    id: 'demo-super',
    name: { sw: 'Mchele Super', en: 'Super Grade Rice' },
    description: {
      sw: 'Punje zilizochaguliwa kwa umakini kwa matumizi ya nyumbani na hafla.',
      en: 'Carefully selected grains for home cooking and special occasions.'
    },
    category: 'White rice',
    pricePerKg: 3200,
    costPerKg: 2250,
    stockKg: 245
  },
  {
    id: 'demo-morogoro',
    name: { sw: 'Mchele wa Morogoro', en: 'Morogoro Rice' },
    description: {
      sw: 'Mchele wa kawaida wa kupikia, wenye ladha na muundo unaopendwa.',
      en: 'A versatile everyday rice with a familiar flavour and texture.'
    },
    category: 'White rice',
    pricePerKg: 2500,
    costPerKg: 1700,
    stockKg: 510
  },
  {
    id: 'demo-dakawa',
    name: { sw: 'Mchele Dakawa', en: 'Dakawa Rice' },
    description: {
      sw: 'Mchele wa punje za wastani, mzuri kwa pilau na wali wa kawaida.',
      en: 'Medium-grain rice for pilau and everyday rice dishes.'
    },
    category: 'Dakawa',
    pricePerKg: 2600,
    costPerKg: 1800,
    stockKg: 290
  },
  {
    id: 'demo-sindano',
    name: { sw: 'Mchele Sindano', en: 'Sindano Long-Grain Rice' },
    description: {
      sw: 'Punje ndefu zinazotengana vizuri baada ya kupikwa.',
      en: 'Long grains that separate well when cooked.'
    },
    category: 'Long grain',
    pricePerKg: 3000,
    costPerKg: 2050,
    stockKg: 185
  },
  {
    id: 'demo-aromatic',
    name: { sw: 'Mchele Wenye Harufu Nzuri', en: 'Aromatic Rice' },
    description: {
      sw: 'Mchele wenye harufu ya asili kwa mapishi maalum.',
      en: 'Naturally aromatic rice for special recipes.'
    },
    category: 'Aromatic',
    pricePerKg: 3800,
    costPerKg: 2700,
    stockKg: 125
  },
  {
    id: 'demo-parboiled',
    name: { sw: 'Mchele wa Kupikwa Awali', en: 'Parboiled Rice' },
    description: {
      sw: 'Mchele uliopikwa kwa mvuke kabla ya kukobolewa; huhifadhi muundo wake.',
      en: 'Steam-treated before milling for a firm texture after cooking.'
    },
    category: 'Parboiled',
    pricePerKg: 2900,
    costPerKg: 2000,
    stockKg: 210
  },
  {
    id: 'demo-brown',
    name: { sw: 'Mchele wa Kahawia', en: 'Brown Rice' },
    description: {
      sw: 'Mchele wa nafaka nzima wenye tabaka la nje lisilokobolewa kabisa.',
      en: 'Whole-grain rice with more of its outer bran layer retained.'
    },
    category: 'Whole grain',
    pricePerKg: 3400,
    costPerKg: 2450,
    stockKg: 95
  },
  {
    id: 'demo-family',
    name: { sw: 'Mchele wa Familia', en: 'Family Table Rice' },
    description: {
      sw: 'Chaguo la matumizi ya kila siku kwa kaya na vikundi.',
      en: 'A practical everyday option for households and group meals.'
    },
    category: 'White rice',
    pricePerKg: 2200,
    costPerKg: 1500,
    stockKg: 640
  },
  {
    id: 'demo-premium',
    name: { sw: 'Mchele Premium', en: 'Premium Selected Rice' },
    description: {
      sw: 'Punje zilizopangwa na kusafishwa kwa uangalifu.',
      en: 'Grains sorted and cleaned with extra care.'
    },
    category: 'Premium',
    pricePerKg: 3600,
    costPerKg: 2550,
    stockKg: 150
  }
].map((product) => ({ ...product, available: true, isTestData: true, testLabel: 'TEST DATA' }));

function profileFor(account) {
  return {
    uid: account.uid,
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

export async function seedDemoData(firestore, emulatorAccounts) {
  const byRole = (role) => emulatorAccounts.find((account) => account.role === role);
  const uidFor = (account, fallback) => emulatorAccounts.find((seeded) => seeded.email === account.email)?.uid || fallback;
  const demoCustomers = DEMO_ACCOUNTS.filter((account) => account.role === 'customer');
  const demoSellers = DEMO_ACCOUNTS.filter((account) => account.role === 'seller');

  for (const product of demoProducts) {
    const { costPerKg, ...publicProduct } = product;
    await firestore.collection('products').doc(product.id).set({
      ...publicProduct,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    }, { merge: true });
    await firestore.collection('productCosts').doc(product.id).set({
      costPerKg,
      isTestData: true,
      testLabel: 'TEST DATA',
      updatedAt: FieldValue.serverTimestamp()
    }, { merge: true });
    await firestore.collection('inventoryMovements').doc(`demo-stock-in-${product.id}`).set({
      productId: product.id,
      productName: product.name,
      direction: 'in',
      quantityKg: product.stockKg,
      reason: 'TEST DATA — opening demo stock',
      actorUid: byRole('manager')?.uid,
      isTestData: true,
      testLabel: 'TEST DATA',
      createdAt: FieldValue.serverTimestamp()
    }, { merge: true });
  }

  for (let index = 0; index < demoCustomers.length; index += 1) {
    const account = demoCustomers[index];
    const profile = profileFor({ ...account, uid: uidFor(account, `demo-customer-${index + 1}`) });
    await firestore.collection('customers').doc(profile.uid).set(profile, { merge: true });
  }

  const customerUid = byRole('customer')?.uid;
  const sellerUid = byRole('seller')?.uid;
  const managerUid = byRole('manager')?.uid;
  const orders = [
    { id: 'demo-order-pending', ref: 'TEST-AM-001', customer: demoCustomers[0], product: demoProducts[0], quantity: 10, status: 'pending', seller: demoSellers[0] },
    { id: 'demo-order-confirmed', ref: 'TEST-AM-002', customer: demoCustomers[1], product: demoProducts[1], quantity: 5, status: 'confirmed', seller: demoSellers[1] },
    { id: 'demo-order-processing', ref: 'TEST-AM-003', customer: demoCustomers[2], product: demoProducts[2], quantity: 8, status: 'processing', seller: demoSellers[2] },
    { id: 'demo-order-ready', ref: 'TEST-AM-004', customer: demoCustomers[3], product: demoProducts[3], quantity: 12, status: 'ready', seller: demoSellers[0] },
    { id: 'demo-order-delivered', ref: 'TEST-AM-005', customer: null, product: demoProducts[4], quantity: 6, status: 'delivered', seller: demoSellers[1] }
  ];

  for (const order of orders) {
    const isSignedInCustomer = !order.customer;
    const customerNumber = order.customer ? demoCustomers.indexOf(order.customer) + 1 : 1;
    await firestore.collection('orders').doc(order.id).set({
      orderRef: order.ref,
      customerUid: isSignedInCustomer
        ? customerUid
        : uidFor(order.customer, `demo-customer-${customerNumber}`),
      customerName: order.customer?.name || byRole('customer')?.name || 'TEST DATA customer',
      phone: order.customer?.phone || byRole('customer')?.phone || '+255700000001',
      deliveryLocation: order.customer?.street || byRole('customer')?.street || 'Dodoma, TEST DATA',
      productId: order.product.id,
      productName: order.product.name,
      quantityKg: order.quantity,
      unitPrice: order.product.pricePerKg,
      unitCostPerKg: order.product.costPerKg,
      total: order.product.pricePerKg * order.quantity,
      status: order.status,
      source: 'demo',
      sellerUid: uidFor(order.seller, sellerUid),
      createdBy: managerUid,
      isTestData: true,
      testLabel: 'TEST DATA',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    }, { merge: true });
  }

  const posItems = [
    { id: 'demo-pos-sale-one', product: demoProducts[0], quantity: 4, paymentStatus: 'unconfirmed' },
    { id: 'demo-pos-sale-two', product: demoProducts[3], quantity: 3, paymentStatus: 'confirmed' }
  ];
  for (const [index, sale] of posItems.entries()) {
    const movementId = `demo-pos-movement-${index + 1}`;
    await firestore.collection('posSales').doc(sale.id).set({
      receiptRef: 'TEST-POS-001',
      source: 'demo-pos',
      paymentStatus: sale.paymentStatus,
      soldBy: sellerUid,
      inventoryMovementId: movementId,
      customerName: demoCustomers[index].name,
      phone: demoCustomers[index].phone,
      region: demoCustomers[index].region,
      district: demoCustomers[index].district,
      ward: demoCustomers[index].ward,
      street: demoCustomers[index].street,
      notes: 'TEST DATA — sample POS transaction',
      productId: sale.product.id,
      productName: sale.product.name,
      quantityKg: sale.quantity,
      unitPrice: sale.product.pricePerKg,
      unitCostPerKg: sale.product.costPerKg,
      total: sale.quantity * sale.product.pricePerKg,
      isTestData: true,
      testLabel: 'TEST DATA',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    }, { merge: true });
    await firestore.collection('inventoryMovements').doc(movementId).set({
      productId: sale.product.id,
      productName: sale.product.name,
      direction: 'out',
      quantityKg: sale.quantity,
      reason: `TEST DATA — POS receipt TEST-POS-001`,
      actorUid: sellerUid,
      source: 'demo-pos',
      posSaleId: sale.id,
      isTestData: true,
      testLabel: 'TEST DATA',
      createdAt: FieldValue.serverTimestamp()
    }, { merge: true });
  }

  await firestore.collection('expenses').doc('demo-expense-delivery').set({
    title: 'TEST DATA — sample delivery fuel',
    amount: 18000,
    createdBy: byRole('director')?.uid,
    isTestData: true,
    testLabel: 'TEST DATA',
    createdAt: FieldValue.serverTimestamp()
  }, { merge: true });

  return { products: demoProducts.length, customers: demoCustomers.length, orders: orders.length, posSales: posItems.length };
}
