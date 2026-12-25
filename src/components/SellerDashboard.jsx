import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import BusinessBrandText from './BusinessBrandText';
import {
  confirmPosPayment,
  createPosSale,
  listAssignedOrders,
  listPosSales,
  listProducts,
  money
} from '../services/data';
import './seller.css';

function productLabel(product, language) {
  if (typeof product === 'string') return product;
  return product?.[language] || product?.sw || product?.en || 'Rice';
}

function showError(error) {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export function SellerOverview() {
  const { user, lang } = useApp();
  const [orders, setOrders] = useState([]);
  const [sales, setSales] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([listAssignedOrders(user.uid), listPosSales(user.uid)])
      .then(([nextOrders, nextSales]) => {
        setOrders(nextOrders);
        setSales(nextSales);
      })
      .catch((cause) => setError(showError(cause)));
  }, [user.uid]);

  const salesTotal = sales.reduce((sum, sale) => sum + Number(sale.total || 0), 0);
  const activeOrders = orders.filter((order) => !['delivered', 'cancelled'].includes(order.status));

  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">ALI MCHELE</span>
          <h1>{lang === 'sw' ? 'Dashibodi ya Muuzaji' : 'Seller Dashboard'}</h1>
        </div>
        <Link className="btn primary" to="/admin/pos">{lang === 'sw' ? 'Anza mauzo' : 'Start a sale'}</Link>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="stats">
        <div className="stat-card"><small>{lang === 'sw' ? 'Oda ulizopangiwa' : 'Assigned orders'}</small><b>{activeOrders.length}</b></div>
        <div className="stat-card"><small>{lang === 'sw' ? 'Mauzo ya POS' : 'POS sales recorded'}</small><b>{money(salesTotal)}</b></div>
        <div className="stat-card"><small>{lang === 'sw' ? 'Malipo yanayosubiri' : 'Payments unconfirmed'}</small><b>{sales.filter((sale) => sale.paymentStatus === 'unconfirmed').length}</b></div>
      </div>
      <div className="panel">
        <h2>{lang === 'sw' ? 'Oda ulizopangiwa hivi karibuni' : 'Recent assigned orders'}</h2>
        {activeOrders.slice(0, 6).map((order) => (
          <p key={order.id}>
            <b>{order.orderRef || order.id.slice(0, 8)}</b> · {order.customerName || '—'} · {order.status}
          </p>
        ))}
        {!activeOrders.length && <p className="muted">{lang === 'sw' ? 'Bado hujapangiwa oda.' : 'No orders have been assigned to you yet.'}</p>}
        <Link className="text-link" to="/admin/orders">{lang === 'sw' ? 'Ona oda zote →' : 'View assigned orders →'}</Link>
      </div>
    </>
  );
}

export function PosScreen() {
  const { lang } = useApp();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    region: '',
    district: '',
    ward: '',
    street: '',
    notes: ''
  });
  const [receipt, setReceipt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function refreshProducts() {
    setProducts(await listProducts());
  }

  useEffect(() => {
    refreshProducts().catch((cause) => setError(showError(cause)));
  }, []);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter((value) => typeof value === 'string' && value.trim()))],
    [products]
  );
  const visibleProducts = products.filter((product) => {
    const name = productLabel(product.name, lang).toLowerCase();
    return (product.available !== false && Number(product.stockKg) > 0)
      && name.includes(search.toLowerCase())
      && (!category || product.category === category);
  });
  const cartTotal = cart.reduce((sum, line) => sum + line.quantityKg * Number(line.pricePerKg), 0);

  function addProduct(product) {
    setError('');
    setReceipt(null);
    const existing = cart.find((line) => line.productId === product.id);
    if (existing && existing.quantityKg >= Number(product.stockKg)) {
      setError(lang === 'sw' ? 'Kiasi kinazidi stock iliyopo.' : 'Quantity exceeds available stock.');
      return;
    }
    if (!existing && cart.length >= 4) {
      setError(lang === 'sw'
        ? 'Risiti moja inaweza kuwa na bidhaa tofauti zisizozidi 4.'
        : 'One receipt can include up to 4 distinct products.');
      return;
    }
    setCart((current) => {
      if (existing) {
        return current.map((line) => line.productId === product.id
          ? { ...line, quantityKg: line.quantityKg + 1 }
          : line);
      }
      return [...current, {
        productId: product.id,
        name: product.name,
        pricePerKg: Number(product.pricePerKg),
        stockKg: Number(product.stockKg),
        quantityKg: 1
      }];
    });
  }

  function updateQuantity(productId, rawValue) {
    const quantityKg = Number(rawValue);
    setCart((current) => current.map((line) => line.productId === productId
      ? { ...line, quantityKg: Math.max(1, Math.min(Number.isSafeInteger(quantityKg) ? quantityKg : 1, line.stockKg)) }
      : line));
  }

  async function submitSale(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await createPosSale({
        items: cart.map(({ productId, quantityKg }) => ({ productId, quantityKg })),
        customer
      });
      setReceipt({ ...result, customerName: customer.name.trim() || 'Walk-in customer', phone: customer.phone });
      setCart([]);
      setCustomer({ name: '', phone: '', region: '', district: '', ward: '', street: '', notes: '' });
      await refreshProducts();
    } catch (cause) {
      setError(showError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-title">
        <div><span className="eyebrow">SALES OPERATIONS</span><h1>{lang === 'sw' ? 'Mauzo ya Dukani (POS)' : 'Point of Sale'}</h1></div>
      </div>
      <p className="muted">
        {lang === 'sw'
          ? 'Hadi bidhaa 4 tofauti kwa risiti moja. Malipo yanarekodiwa kama hayajathibitishwa hadi mfanyakazi aliyeidhinishwa athibitishe.'
          : 'Up to 4 distinct products per receipt. Payment stays unconfirmed until authorized staff confirm it.'}
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="pos-workspace">
        <section className="panel pos-products">
          <div className="pos-filters">
            <input aria-label={lang === 'sw' ? 'Tafuta bidhaa' : 'Search products'} placeholder={lang === 'sw' ? 'Tafuta bidhaa' : 'Search products'} value={search} onChange={(event) => setSearch(event.target.value)} />
            <select aria-label={lang === 'sw' ? 'Aina ya bidhaa' : 'Product category'} value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">{lang === 'sw' ? 'Aina zote' : 'All categories'}</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div className="pos-product-grid">
            {visibleProducts.map((product) => (
              <button className="pos-product-card" key={product.id} onClick={() => addProduct(product)} type="button">
                <img src={product.imageUrl || '/logo/ali-mchele-mark.svg'} alt="" />
                <b>{productLabel(product.name, lang)}</b>
                <span>{money(product.pricePerKg)} / kg</span>
                <small>{product.stockKg} kg {lang === 'sw' ? 'ipo' : 'available'}</small>
              </button>
            ))}
            {!visibleProducts.length && <p className="muted">{lang === 'sw' ? 'Hakuna bidhaa zinazopatikana.' : 'No available products found.'}</p>}
          </div>
        </section>

        <form className="panel pos-cart" onSubmit={submitSale}>
          <h2>{lang === 'sw' ? 'Mkokoteni wa mauzo' : 'Sale cart'}</h2>
          {cart.map((line) => (
            <div className="pos-cart-line" key={line.productId}>
              <div><b>{productLabel(line.name, lang)}</b><small>{money(line.pricePerKg)} / kg</small></div>
              <input aria-label={`${productLabel(line.name, lang)} quantity`} type="number" min="1" max={line.stockKg} step="1" value={line.quantityKg} onChange={(event) => updateQuantity(line.productId, event.target.value)} />
              <b>{money(line.quantityKg * line.pricePerKg)}</b>
              <button className="icon-btn danger" type="button" aria-label={`Remove ${productLabel(line.name, lang)}`} onClick={() => setCart((current) => current.filter((item) => item.productId !== line.productId))}>×</button>
            </div>
          ))}
          {!cart.length && <p className="muted">{lang === 'sw' ? 'Chagua bidhaa ili kuanza.' : 'Select products to start a sale.'}</p>}
          <div className="pos-customer-fields">
            <h3>{lang === 'sw' ? 'Taarifa za mteja (si lazima kwa mteja wa dukani)' : 'Customer details (optional for walk-ins)'}</h3>
            <label>{lang === 'sw' ? 'Jina kamili' : 'Full name'}<input value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} /></label>
            <label>{lang === 'sw' ? 'Namba ya simu' : 'Phone'}<input type="tel" value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} /></label>
            <label>{lang === 'sw' ? 'Mkoa' : 'Region'}<input value={customer.region} onChange={(event) => setCustomer({ ...customer, region: event.target.value })} /></label>
            <label>{lang === 'sw' ? 'Wilaya' : 'District'}<input value={customer.district} onChange={(event) => setCustomer({ ...customer, district: event.target.value })} /></label>
            <label>{lang === 'sw' ? 'Kata' : 'Ward'}<input value={customer.ward} onChange={(event) => setCustomer({ ...customer, ward: event.target.value })} /></label>
            <label>{lang === 'sw' ? 'Mtaa / eneo' : 'Street / village'}<input value={customer.street} onChange={(event) => setCustomer({ ...customer, street: event.target.value })} /></label>
            <label>{lang === 'sw' ? 'Maelezo' : 'Notes'}<textarea value={customer.notes} onChange={(event) => setCustomer({ ...customer, notes: event.target.value })} /></label>
          </div>
          <div className="pos-total"><span>{lang === 'sw' ? 'Jumla' : 'Total'}</span><b>{money(cartTotal)}</b></div>
          <button className="btn primary full" disabled={busy || !cart.length}>
            {busy ? (lang === 'sw' ? 'Inahifadhi…' : 'Saving…') : (lang === 'sw' ? 'Hifadhi mauzo' : 'Save sale')}
          </button>
          <small>{lang === 'sw' ? 'Hali ya malipo: Haijathibitishwa' : 'Payment status: Unconfirmed'}</small>
        </form>
      </div>

      {receipt && (
        <section className="panel pos-receipt" aria-label="Receipt">
          <div className="pos-receipt-head">
            <div><BusinessBrandText /><span>Dodoma, Tanzania</span></div>
            <strong>{receipt.receiptRef}</strong>
          </div>
          <p>{lang === 'sw' ? 'Mteja' : 'Customer'}: {receipt.customerName}</p>
          {receipt.phone && <p>{lang === 'sw' ? 'Simu' : 'Phone'}: {receipt.phone}</p>}
          <div className="table-wrap">
            <table><thead><tr><th>{lang === 'sw' ? 'Bidhaa' : 'Product'}</th><th>{lang === 'sw' ? 'Kiasi' : 'Quantity'}</th><th>{lang === 'sw' ? 'Jumla' : 'Total'} (TZS)</th></tr></thead>
              <tbody>{receipt.lines.map((line) => <tr key={line.id}><td>{productLabel(line.productName, lang)}</td><td>{line.quantityKg} kg</td><td>{money(line.total)}</td></tr>)}</tbody>
              <tfoot><tr><th colSpan="2">{lang === 'sw' ? 'Jumla' : 'Total'}</th><th>{money(receipt.total)}</th></tr></tfoot>
            </table>
          </div>
          <p>{lang === 'sw' ? 'Hali ya malipo: Haijathibitishwa' : 'Payment status: Unconfirmed'}</p>
          <button className="btn outline pos-print-button" onClick={() => window.print()} type="button">{lang === 'sw' ? 'Chapisha risiti' : 'Print receipt'}</button>
        </section>
      )}
    </>
  );
}

export function PosSalesHistory() {
  const { user, profile, lang } = useApp();
  const isSeller = profile?.role === 'seller';
  const [sales, setSales] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  async function refresh() {
    setSales(await listPosSales(isSeller ? user.uid : null));
  }

  useEffect(() => {
    refresh().catch((cause) => setError(showError(cause)));
  }, [isSeller, user.uid]);

  async function confirmPayment(saleId) {
    setError('');
    setBusyId(saleId);
    try {
      await confirmPosPayment(saleId, auth.currentUser.uid);
      await refresh();
    } catch (cause) {
      setError(showError(cause));
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="panel">
      <div className="page-title"><div><span className="eyebrow">POS</span><h1>{lang === 'sw' ? 'Historia ya Mauzo' : 'POS Sales History'}</h1></div></div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>{lang === 'sw' ? 'Risiti' : 'Receipt'}</th><th>{lang === 'sw' ? 'Bidhaa' : 'Product'}</th><th>{lang === 'sw' ? 'Mteja' : 'Customer'}</th><th>{lang === 'sw' ? 'Kiasi' : 'Qty'}</th><th>Total (TZS)</th><th>{lang === 'sw' ? 'Malipo' : 'Payment'}</th>{!isSeller && <th>{lang === 'sw' ? 'Kitendo' : 'Action'}</th>}</tr></thead>
          <tbody>{sales.map((sale) => (
            <tr key={sale.id}>
              <td>{sale.receiptRef}{sale.isTestData && <span className="demo-badge inline">TEST DATA</span>}</td>
              <td>{productLabel(sale.productName, lang)}</td>
              <td>{sale.customerName || '—'}</td>
              <td>{sale.quantityKg} kg</td>
              <td>{money(sale.total)}</td>
              <td>{sale.paymentStatus === 'confirmed' ? (lang === 'sw' ? 'Imethibitishwa' : 'Confirmed') : (lang === 'sw' ? 'Haijathibitishwa' : 'Unconfirmed')}</td>
              {!isSeller && <td>{sale.paymentStatus === 'unconfirmed' && <button className="btn small primary" disabled={busyId === sale.id} onClick={() => confirmPayment(sale.id)}>{lang === 'sw' ? 'Thibitisha malipo' : 'Confirm payment'}</button>}</td>}
            </tr>
          ))}</tbody>
        </table>
        {!sales.length && <p className="muted">{lang === 'sw' ? 'Hakuna mauzo ya POS yaliyorekodiwa.' : 'No POS sales have been recorded.'}</p>}
      </div>
    </div>
  );
}
