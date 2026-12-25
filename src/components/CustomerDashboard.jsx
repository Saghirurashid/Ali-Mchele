import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Globe2,
  Heart,
  ImagePlus,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  PackageCheck,
  Phone,
  ShoppingBag,
  UserRound,
  Wheat,
  X
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { useApp } from '../context/AppContext';
import { auth } from '../lib/firebase';
import {
  listCustomerOrders,
  listProducts,
  money,
  saveCustomerProfile,
  updateCustomerFavorites,
  whatsappUrl
} from '../services/data';
import { uploadImage } from '../services/images';
import BusinessBrandText from './BusinessBrandText';

const copy = {
  en: {
    dashboard: 'Dashboard',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    overview: 'Overview',
    orders: 'My orders',
    favorites: 'Favorites',
    profile: 'My profile',
    logout: 'Logout',
    hello: 'Welcome back,',
    intro: 'Your rice orders and account details, all in one place.',
    bannerTitle: 'Good food starts with good rice.',
    bannerBody: 'Carefully selected rice from Tanzania, delivered to your home.',
    shop: 'Shop rice',
    available: 'Available',
    unavailable: 'Out of stock',
    quickOrder: 'Place an order',
    totalOrders: 'Total orders',
    pendingOrders: 'Pending',
    confirmedOrders: 'Confirmed',
    completedOrders: 'Completed',
    recentOrders: 'Recent orders',
    seeAll: 'See all',
    noOrders: 'No orders yet. Your next meal starts here.',
    orderNow: 'Browse rice',
    reference: 'Reference',
    product: 'Product',
    quantity: 'Quantity',
    total: 'Estimated total',
    status: 'Status',
    date: 'Date',
    contact: 'Ask about this order',
    noFavorites: 'You have not saved any favorites yet.',
    saveFavorites: 'Explore products',
    completion: 'Profile completion',
    completeTitle: 'Complete your delivery details',
    completeBody: 'Add your phone number and delivery address to use your customer account.',
    complete: 'Complete your profile',
    completeSuccess: 'Your profile is complete.',
    save: 'Save changes',
    saving: 'Saving…',
    fullName: 'Full name',
    email: 'Email address',
    phone: 'Phone number',
    region: 'Region',
    district: 'District',
    ward: 'Ward',
    street: 'Street / delivery location',
    photo: 'Profile photo',
    changePhoto: 'Upload a photo',
    address: 'Delivery address',
    loading: 'Loading your account…',
    emptyProduct: 'This product is no longer available.',
    stages: ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Delivered'],
    statuses: {
      pending: 'Pending',
      confirmed: 'Confirmed',
      processing: 'Preparing',
      ready: 'Ready for pickup',
      delivered: 'Delivered',
      cancelled: 'Cancelled'
    }
  },
  sw: {
    dashboard: 'Dashibodi',
    openMenu: 'Fungua menyu',
    closeMenu: 'Funga menyu',
    overview: 'Muhtasari',
    orders: 'Oda zangu',
    favorites: 'Vipendwa',
    profile: 'Wasifu wangu',
    logout: 'Toka',
    hello: 'Karibu tena,',
    intro: 'Oda zako za mchele na taarifa za akaunti yako sehemu moja.',
    bannerTitle: 'Chakula bora huanza na mchele bora.',
    bannerBody: 'Mchele uliochaguliwa kwa umakini kutoka Tanzania, tunakuletea nyumbani.',
    shop: 'Nunua mchele',
    available: 'Unapatikana',
    unavailable: 'Umeisha',
    quickOrder: 'Agiza mchele',
    totalOrders: 'Oda zote',
    pendingOrders: 'Zinazosubiri',
    confirmedOrders: 'Zilizothibitishwa',
    completedOrders: 'Zilizokamilika',
    recentOrders: 'Oda za hivi karibuni',
    seeAll: 'Zote',
    noOrders: 'Bado huna oda. Agizo lako linalofuata linaanzia hapa.',
    orderNow: 'Angalia mchele',
    reference: 'Namba ya oda',
    product: 'Bidhaa',
    quantity: 'Kiasi',
    total: 'Jumla inayokadiriwa',
    status: 'Hali',
    date: 'Tarehe',
    contact: 'Uliza kuhusu oda hii',
    noFavorites: 'Bado hujahifadhi bidhaa unazopenda.',
    saveFavorites: 'Angalia bidhaa',
    completion: 'Ukamilifu wa wasifu',
    completeTitle: 'Kamilisha taarifa za kufikishiwa',
    completeBody: 'Ongeza namba yako ya simu na anwani ya kufikishiwa ili kutumia akaunti yako.',
    complete: 'Kamilisha wasifu wako',
    completeSuccess: 'Wasifu wako umekamilika.',
    save: 'Hifadhi mabadiliko',
    saving: 'Inahifadhi…',
    fullName: 'Jina kamili',
    email: 'Barua pepe',
    phone: 'Namba ya simu',
    region: 'Mkoa',
    district: 'Wilaya',
    ward: 'Kata',
    street: 'Mtaa / eneo la kufikishiwa',
    photo: 'Picha ya wasifu',
    changePhoto: 'Pakia picha',
    address: 'Anwani ya kufikishiwa',
    loading: 'Inapakia akaunti yako…',
    emptyProduct: 'Bidhaa hii haipatikani tena.',
    stages: ['Inasubiri', 'Imethibitishwa', 'Inaandaliwa', 'Tayari', 'Imewasilishwa'],
    statuses: {
      pending: 'Inasubiri',
      confirmed: 'Imethibitishwa',
      processing: 'Inaandaliwa',
      ready: 'Tayari kuchukuliwa',
      delivered: 'Imewasilishwa',
      cancelled: 'Imefutwa'
    }
  }
};

const addressFields = ['phone', 'region', 'district', 'ward', 'street'];

function productName(product, lang) {
  if (typeof product === 'string') return product;
  return product?.[lang] || product?.sw || product?.en || (lang === 'sw' ? 'Mchele' : 'Rice');
}

function profileComplete(profile) {
  return Boolean(String(profile?.name || '').trim()
    && String(profile?.email || '').trim()
    && addressFields.every((field) => String(profile?.[field] || '').trim()));
}

function orderDate(timestamp, locale) {
  const date = timestamp?.toDate ? timestamp.toDate() : timestamp ? new Date(timestamp) : null;
  return date && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
    : '—';
}

function orderStatus(order, text) {
  return text.statuses[order.status] || order.status || text.statuses.pending;
}

function statusProgress(status) {
  return ['pending', 'confirmed', 'processing', 'ready', 'delivered'].indexOf(status);
}

function OrderCard({ order, text, lang, whatsappNumber }) {
  const name = productName(order.productName, lang);
  const message = lang === 'sw'
    ? `Habari Ali Mchele, ninaulizia oda ${order.orderRef || order.id} (${name}, ${order.quantityKg} kg).`
    : `Hello Ali Mchele, I have a question about order ${order.orderRef || order.id} (${name}, ${order.quantityKg} kg).`;

  return (
    <article className="customer-order-card">
      <div className="customer-order-head">
        <div>
          <span className="customer-order-ref">{order.orderRef || order.id.slice(0, 10)}</span>
          <small>{orderDate(order.createdAt, lang === 'sw' ? 'sw-TZ' : 'en-TZ')}</small>
        </div>
        <span className={`customer-status customer-status-${order.status || 'pending'}`}>
          {order.isTestData && <span className="demo-badge inline">TEST DATA</span>}
          {orderStatus(order, text)}
        </span>
      </div>
      <div className="customer-order-details">
        <div><small>{text.product}</small><b>{name}</b></div>
        <div><small>{text.quantity}</small><b>{order.quantityKg || 0} kg</b></div>
        <div><small>{text.total}</small><b>{money(order.total)}</b></div>
      </div>
      <div className="customer-order-foot">
        <div className="customer-progress" aria-label={orderStatus(order, text)}>
          {text.stages.map((stage, index) => (
            <span
              className={order.status !== 'cancelled' && index <= statusProgress(order.status) ? 'is-done' : ''}
              key={stage}
            />
          ))}
        </div>
        <a
          className="customer-whatsapp"
          href={whatsappUrl(message, whatsappNumber)}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={16} /> {text.contact}
        </a>
      </div>
    </article>
  );
}

export default function CustomerDashboard() {
  const { user, profile, lang, setLang, businessSettings } = useApp();
  const text = copy[lang === 'sw' ? 'sw' : 'en'];
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({});
  const complete = profileComplete({ ...profile, email: profile?.email || user?.email });

  useEffect(() => {
    setForm({
      name: profile?.name || user?.displayName || '',
      email: profile?.email || user?.email || '',
      phone: profile?.phone || '',
      region: profile?.region || '',
      district: profile?.district || '',
      ward: profile?.ward || '',
      street: profile?.street || '',
      photoURL: profile?.photoURL || user?.photoURL || ''
    });
  }, [profile, user]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([listCustomerOrders(user.uid), listProducts()])
      .then(([nextOrders, nextProducts]) => {
        if (!active) return;
        setOrders(nextOrders);
        setProducts(nextProducts);
      })
      .catch((cause) => {
        if (active) setError(cause.message || 'Could not load your account.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user.uid]);

  useEffect(() => {
    if (!complete) setActiveTab('profile');
  }, [complete]);

  const favoriteIds = Array.isArray(profile?.favoriteProductIds) ? profile.favoriteProductIds : [];
  const favorites = useMemo(() => {
    const ids = new Set(favoriteIds);
    return products.filter((product) => ids.has(product.id));
  }, [products, favoriteIds]);
  const percent = Math.round(
    (['name', 'email', ...addressFields].filter((field) => String(
      field === 'email' ? profile?.email || user?.email : profile?.[field] || ''
    ).trim()).length / 7) * 100
  );

  async function toggleFavorite(productId) {
    setError('');
    const current = Array.isArray(profile?.favoriteProductIds) ? profile.favoriteProductIds : [];
    const next = current.includes(productId)
      ? current.filter((id) => id !== productId)
      : [...current, productId];
    try {
      await updateCustomerFavorites(user.uid, next);
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await saveCustomerProfile(user.uid, form);
      setNotice(text.completeSuccess);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }

  async function choosePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setError('');
    try {
      const photoURL = await uploadImage(file, 'customers');
      setForm((current) => ({ ...current, photoURL }));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setPhotoBusy(false);
      event.target.value = '';
    }
  }

  const menuItems = [
    ['overview', LayoutDashboard, text.overview],
    ['orders', ClipboardList, text.orders],
    ['favorites', Heart, text.favorites],
    ['profile', UserRound, text.profile]
  ];
  const displayName = profile?.name || user?.displayName || user?.email || '';

  if (loading) {
    return <main className="customer-loading"><span className="customer-spinner" />{text.loading}</main>;
  }

  return (
    <main className="customer-dashboard">
      {menuOpen && <button className="customer-backdrop" aria-label={text.closeMenu} onClick={() => setMenuOpen(false)} />}
      <aside id="customer-navigation" className={`customer-sidebar${menuOpen ? ' is-open' : ''}`}>
        <Link to="/" className="customer-brand">
          <span className="customer-brand-mark"><Leaf size={22} /></span>
          <BusinessBrandText />
        </Link>
        <button type="button" className="customer-menu-close" aria-label={text.closeMenu} onClick={() => setMenuOpen(false)}>
          <X size={20} />
        </button>
        <p className="customer-nav-label">{text.dashboard}</p>
        <nav className="customer-nav" aria-label={text.dashboard}>
          {menuItems.map(([id, Icon, label]) => (
            <button
              className={activeTab === id ? 'is-active' : ''}
              aria-current={activeTab === id ? 'page' : undefined}
              key={id}
              onClick={() => { setActiveTab(id); setMenuOpen(false); }}
              disabled={!complete && id !== 'profile'}
              type="button"
            >
              <Icon size={18} /> {label}
              {id === 'profile' && !complete && <i aria-label={text.complete} />}
            </button>
          ))}
        </nav>
        <div className="customer-sidebar-bottom">
          <div className="customer-completion">
            <div><span>{text.completion}</span><b>{percent}%</b></div>
            <span className="customer-completion-track"><i style={{ width: `${percent}%` }} /></span>
          </div>
          <button className="customer-language" onClick={() => setLang(lang === 'sw' ? 'en' : 'sw')} type="button">
            <Globe2 size={17} /> {lang === 'sw' ? 'English' : 'Kiswahili'}
          </button>
          <button className="customer-logout" onClick={() => signOut(auth)} type="button">
            <LogOut size={18} /> {text.logout}
          </button>
          <div className="customer-sidebar-user">
            <img src={form.photoURL || '/logo/ali-mchele-mark.svg'} alt="" />
            <span><b>{displayName}</b><small>{user?.email}</small></span>
          </div>
        </div>
      </aside>

      <section className="customer-main">
        <header className="customer-topbar">
          <button className="customer-menu-open" aria-controls="customer-navigation" aria-expanded={menuOpen} aria-label={menuOpen ? text.closeMenu : text.openMenu} onClick={() => setMenuOpen((open) => !open)} type="button">
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <div><span>{text.dashboard}</span><b>/ {text[activeTab] || text.overview}</b></div>
          <Link className="customer-avatar" to="/account" onClick={() => setActiveTab('profile')}>
            <img src={form.photoURL || '/logo/ali-mchele-mark.svg'} alt={displayName} />
          </Link>
        </header>

        <div className="customer-content">
          <div className="customer-page-heading">
            <div>
              <span className="customer-eyebrow">{text.dashboard}</span>
              <h1>{text.hello} {displayName}</h1>
              <p>{text.intro}</p>
            </div>
            <Link to="/products" className="customer-primary-button"><ShoppingBag size={17} /> {text.quickOrder}</Link>
          </div>

          {!complete && (
            <div className="customer-profile-alert">
              <div><Phone size={20} /><span><b>{text.completeTitle}</b><small>{text.completeBody}</small></span></div>
              <button onClick={() => setActiveTab('profile')} type="button">{text.complete} <ArrowRight size={16} /></button>
            </div>
          )}

          {error && <p className="customer-error" role="alert">{error}</p>}

          {activeTab === 'overview' && complete && (
            <>
              <section className="customer-rice-banner">
                <div className="customer-rice-banner-copy">
                  <span><Wheat size={15} /> ALI MCHELE · KARIBU YAKO</span>
                  <h2>{text.bannerTitle}</h2>
                  <p>{text.bannerBody}</p>
                  <Link to="/products">{text.shop} <ArrowRight size={16} /></Link>
                </div>
                <div className="customer-rice-art" aria-hidden="true"><Wheat size={112} strokeWidth={1.1} /></div>
              </section>

              <section className="customer-stats" aria-label={text.dashboard}>
                <div><span className="stat-icon stat-icon-green"><ClipboardList size={20} /></span><small>{text.totalOrders}</small><b>{orders.length}</b><i>{text.orders}</i></div>
                <div><span className="stat-icon stat-icon-gold"><Clock3 size={20} /></span><small>{text.pendingOrders}</small><b>{orders.filter((order) => order.status === 'pending').length}</b><i>{text.statuses.pending}</i></div>
                <div><span className="stat-icon stat-icon-blue"><CheckCircle2 size={20} /></span><small>{text.confirmedOrders}</small><b>{orders.filter((order) => order.status === 'confirmed').length}</b><i>{text.statuses.confirmed}</i></div>
                <div><span className="stat-icon stat-icon-green"><PackageCheck size={20} /></span><small>{text.completedOrders}</small><b>{orders.filter((order) => order.status === 'delivered').length}</b><i>{text.statuses.delivered}</i></div>
              </section>

              <section className="customer-section">
                <div className="customer-section-heading"><div><span className="customer-eyebrow">{text.orders}</span><h2>{text.recentOrders}</h2></div><button onClick={() => setActiveTab('orders')} type="button">{text.seeAll} <ArrowRight size={15} /></button></div>
                {orders.length ? (
                  <div className="customer-order-list">{orders.slice(0, 4).map((order) => <OrderCard key={order.id} order={order} text={text} lang={lang} whatsappNumber={businessSettings.whatsappNumber} />)}</div>
                ) : (
                  <div className="customer-empty"><ShoppingBag size={30} /><b>{text.noOrders}</b><Link to="/products">{text.orderNow} <ArrowRight size={15} /></Link></div>
                )}
              </section>

              {favorites.length > 0 && (
                <section className="customer-section">
                  <div className="customer-section-heading"><div><span className="customer-eyebrow">{text.favorites}</span><h2>{text.favorites}</h2></div><button onClick={() => setActiveTab('favorites')} type="button">{text.seeAll} <ArrowRight size={15} /></button></div>
                  <FavoriteProducts products={favorites.slice(0, 3)} lang={lang} text={text} onToggle={toggleFavorite} />
                </section>
              )}
            </>
          )}

          {activeTab === 'orders' && complete && (
            <section className="customer-section">
              <div className="customer-section-heading"><div><span className="customer-eyebrow">{text.dashboard}</span><h2>{text.orders}</h2></div><Link to="/products">{text.quickOrder} <ArrowRight size={15} /></Link></div>
              {orders.length ? <div className="customer-order-list">{orders.map((order) => <OrderCard key={order.id} order={order} text={text} lang={lang} whatsappNumber={businessSettings.whatsappNumber} />)}</div> : <div className="customer-empty"><ShoppingBag size={30} /><b>{text.noOrders}</b><Link to="/products">{text.orderNow} <ArrowRight size={15} /></Link></div>}
            </section>
          )}

          {activeTab === 'favorites' && complete && (
            <section className="customer-section">
              <div className="customer-section-heading"><div><span className="customer-eyebrow">{text.dashboard}</span><h2>{text.favorites}</h2></div><Link to="/products">{text.shop} <ArrowRight size={15} /></Link></div>
              {favorites.length ? <FavoriteProducts products={favorites} lang={lang} text={text} onToggle={toggleFavorite} /> : <div className="customer-empty"><Heart size={30} /><b>{text.noFavorites}</b><Link to="/products">{text.saveFavorites} <ArrowRight size={15} /></Link></div>}
            </section>
          )}

          {activeTab === 'profile' && (
            <section className="customer-section customer-profile-section">
              <div className="customer-section-heading"><div><span className="customer-eyebrow">{text.dashboard}</span><h2>{text.profile}</h2></div><span className={`customer-profile-state${complete ? ' is-complete' : ''}`}>{complete ? <CheckCircle2 size={16} /> : <MapPin size={16} />}{complete ? text.completeSuccess : `${percent}%`}</span></div>
              <form className="customer-profile-form" onSubmit={saveProfile}>
                <div className="customer-photo-field">
                  <img src={form.photoURL || '/logo/ali-mchele-mark.svg'} alt={displayName} />
                  <div><b>{text.photo}</b><small>{text.changePhoto}</small><label className="customer-upload-button"><ImagePlus size={16} />{photoBusy ? text.loading : text.changePhoto}<input accept="image/*" type="file" onChange={choosePhoto} disabled={photoBusy} /></label></div>
                </div>
                <div className="customer-form-grid">
                  <label>{text.fullName}<input required value={form.name || ''} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
                  <label>{text.email}<input type="email" value={form.email || ''} readOnly /></label>
                  <label>{text.phone}<input required autoComplete="tel" type="tel" value={form.phone || ''} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
                  <label>{text.region}<input required value={form.region || ''} onChange={(event) => setForm({ ...form, region: event.target.value })} /></label>
                  <label>{text.district}<input required value={form.district || ''} onChange={(event) => setForm({ ...form, district: event.target.value })} /></label>
                  <label>{text.ward}<input required value={form.ward || ''} onChange={(event) => setForm({ ...form, ward: event.target.value })} /></label>
                  <label className="customer-form-wide">{text.street}<input required value={form.street || ''} onChange={(event) => setForm({ ...form, street: event.target.value })} /></label>
                </div>
                {notice && <p className="customer-success" role="status">{notice}</p>}
                <button className="customer-primary-button" disabled={saving || photoBusy} type="submit">{saving ? text.saving : text.save}</button>
              </form>
            </section>
          )}
        </div>
      </section>
    </main>
  );
}

function FavoriteProducts({ products, lang, text, onToggle }) {
  return (
    <div className="customer-favorite-grid">
      {products.map((product) => (
        <article className="customer-favorite-card" key={product.id}>
          <Link to={`/products/${product.id}`} className="customer-favorite-image">
            <img src={product.imageUrl || '/logo/ali-mchele-mark.svg'} alt={productName(product.name, lang)} />
          </Link>
          <div><span>{product.available === false ? text.unavailable : text.available}</span><h3>{productName(product.name, lang)}</h3><b>{money(product.pricePerKg)} <small>/ kg</small></b><Link className="customer-product-link" to={`/products/${product.id}`}>{text.shop} <ArrowRight size={14} /></Link></div>
          <button aria-label={`${text.favorites}: ${productName(product.name, lang)}`} onClick={() => onToggle(product.id)} type="button"><Heart size={18} fill="currentColor" /></button>
        </article>
      ))}
    </div>
  );
}
