import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Menu, X, Leaf, ShoppingBag, LayoutDashboard, Package, ClipboardList, Users, BarChart3, LogOut, Globe, Plus, Pencil, Trash2, MessageCircle, Upload, CircleDollarSign, Boxes, Settings as SettingsIcon, Heart } from 'lucide-react';
import { useApp } from './context/AppContext';
import { auth, db, firebaseReady, missingFirebaseConfig } from './lib/firebase';
import { authErrorMessage } from './lib/auth-errors';
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithEmailAndPassword, signInWithPopup, signOut, sendPasswordResetEmail } from 'firebase/auth';
import { doc, setDoc, collection, serverTimestamp, getDoc, getDocs } from 'firebase/firestore';
import { assignOrderToSeller, listAssignedOrders, listUsers, listProducts, listPosSales, getProductCost, saveProduct, removeProduct, listOrders, listAllOrders, changeOrderStatus, createManualOrder, listExpenses, addExpense, createOnlineOrder, ensureGoogleCustomerProfile, money, updateCustomerFavorites, whatsappUrl } from './services/data';
import { uploadImage } from './services/images';
import { AuditLog, InventoryManagement, TeamManagement } from './components/ManagementPages';
import BusinessReports from './components/BusinessReports';
import CustomerDashboard from './components/CustomerDashboard';
import BusinessSettings from './components/BusinessSettings';
import { PosSalesHistory, PosScreen, SellerOverview } from './components/SellerDashboard';
import BusinessBrandText from './components/BusinessBrandText';

function Header(){
 const {t,lang,setLang,user,profile}=useApp();
 const {pathname}=useLocation();
 const [open,setOpen]=useState(false);
 const headerRef=useRef(null);
 useEffect(()=>setOpen(false),[pathname]);
 useEffect(()=>{
  function closeOnEscape(event){if(event.key==='Escape')setOpen(false)}
  window.addEventListener('keydown',closeOnEscape);
  return ()=>window.removeEventListener('keydown',closeOnEscape);
 },[]);
 useEffect(()=>{
  if(!open)return undefined;
  function closeOnOutside(event){
   if(!headerRef.current?.contains(event.target))setOpen(false);
  }
  document.addEventListener('pointerdown',closeOnOutside);
  return ()=>document.removeEventListener('pointerdown',closeOnOutside);
 },[open]);
 const closeMenu=()=>setOpen(false);
 const closeMenuIfCurrent=(destination)=>()=>{if(pathname===destination)closeMenu()};
 const dashboardPath=user?(profile?.role==='customer'?'/account':'/admin'):'/login';
 const dashboardLabel=user&&profile?.role==='customer'?(lang==='sw'?'Akaunti':'Account'):t.dashboard;
 return <header ref={headerRef} className="topbar">
  <Link to="/" className="brand" onClick={closeMenuIfCurrent('/')}><span className="brandmark"><Leaf/></span><BusinessBrandText/></Link>
  <button type="button" className="mobile-toggle" aria-controls="primary-navigation" aria-expanded={open} aria-label={open?(lang==='sw'?'Funga menyu':'Close menu'):(lang==='sw'?'Fungua menyu':'Open menu')} onClick={()=>setOpen(value=>!value)}>{open?<X/>:<Menu/>}</button>
  <nav id="primary-navigation" className={open?'nav open':'nav'} aria-label={lang==='sw'?'Urambazaji mkuu':'Main navigation'}>
   <NavLink to="/" onClick={closeMenuIfCurrent('/')}>{t.home}</NavLink>
   <NavLink to="/products" onClick={closeMenuIfCurrent('/products')}>{t.products}</NavLink>
   <NavLink to="/about" onClick={closeMenuIfCurrent('/about')}>{t.about}</NavLink>
   <NavLink to="/contact" onClick={closeMenuIfCurrent('/contact')}>{t.contact}</NavLink>
   <NavLink className="nav-cta" to={dashboardPath} onClick={closeMenuIfCurrent(dashboardPath)}>{user?dashboardLabel:t.login}</NavLink>
   <button type="button" className="lang" onClick={()=>setLang(lang==='sw'?'en':'sw')}><Globe size={16}/>{lang==='sw'?'EN':'SW'}</button>
  </nav>
 </header>
}
function Footer(){const {t,businessSettings}=useApp();return <footer><div className="footer-inner"><div><div className="brand footer-brand"><span className="brandmark"><Leaf/></span><BusinessBrandText/></div><p>{t.heroSub}</p></div><div><b>{t.contact}</b><p>{businessSettings.businessAddress||'Dodoma, Tanzania'}</p>{businessSettings.operatingHours&&<p>{businessSettings.operatingHours}</p>}<p><a href={whatsappUrl('',businessSettings.whatsappNumber)} target="_blank" rel="noreferrer">WhatsApp: {businessSettings.whatsappNumber}</a></p></div><div><b>{t.products}</b><p><Link to="/products">{t.shop}</Link></p><p><Link to="/login">{t.login}</Link></p></div></div><div className="copyright">© {new Date().getFullYear()} {businessSettings.businessName||'ALI MCHELE'}. Ubora • Uaminifu • Mafanikio.</div></footer>}
function Notice(){const {firebaseReady,firebaseStatus,t,lang}=useApp();if(!firebaseReady)return <div className="notice"><b>Firebase:</b> {t.firebaseMissing} {lang==='sw'?'Vigezo vinavyokosekana:':'Missing variables:'} {missingFirebaseConfig.join(', ')}</div>;if(firebaseStatus==='checking')return <div className="notice"><b>Firebase:</b> {t.firebaseChecking}</div>;if(firebaseStatus==='connected')return <div className="notice connected"><b>Firebase:</b> {t.firebaseConnected}</div>;return <div className="notice"><b>Firebase:</b> {t.firebaseFailed} {firebaseStatus} {lang==='sw'?'Angalia kuwa Firestore imewezeshwa na sheria zinaruhusu kusoma bidhaa.':'Check that Firestore is enabled and rules allow reading products.'}</div>}
function Home(){const {t,businessSettings}=useApp();const [products,setProducts]=useState([]);useEffect(()=>{if(firebaseReady)listProducts().then(setProducts).catch(console.error)},[]);return <><section className="hero"><div className="hero-copy"><span className="eyebrow">UBORA • UAMINIFU • MAFANIKIO</span><h1>{t.welcome}<br/><em>{t.hero}</em></h1><p>{t.heroSub}</p><div className="actions"><Link className="btn primary" to="/products">{t.shop} <ShoppingBag size={17}/></Link><a className="btn outline" href={whatsappUrl('Habari Ali Mchele, naomba taarifa za bidhaa zenu.',businessSettings.whatsappNumber)} target="_blank" rel="noreferrer"><MessageCircle size={17}/> WhatsApp</a></div><p className="location">⌖ {t.location}</p></div><div className="hero-visual"><div className="rice-circle"><img src="https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1000&q=85" alt="Mchele bora"/></div><div className="floating-tag">Mchele Bora<br/><b>50 KG</b></div></div></section><section className="section"><div className="section-head"><div><span className="eyebrow">CHAGUO LETU</span><h2>{t.featured}</h2></div><Link to="/products" className="text-link">{t.shop} →</Link></div>{products.length?<ProductGrid products={products.slice(0,4)}/>:<div className="empty"><Package size={34}/><p>{t.noProducts}</p><small>Bidhaa zitaonekana hapa baada ya meneja kuziongeza kwenye dashibodi.</small></div>}</section><section className="promise"><div><Leaf/><b>Ubora wa Kuaminika</b><span>Mchele uliochaguliwa kwa umakini.</span></div><div><Boxes/><b>Jumla na Rejareja</b><span>Mahitaji ya familia na biashara.</span></div><div><MessageCircle/><b>Huduma kwa Wateja</b><span>Wasiliana nasi kwa urahisi.</span></div></section></>}
function ProductGrid({products}){
 const {t,lang,user,profile}=useApp();
 const [favoriteError,setFavoriteError]=useState('');
 const favoriteIds=Array.isArray(profile?.favoriteProductIds)?profile.favoriteProductIds:[];
 async function toggleFavorite(productId){
  setFavoriteError('');
  const next=favoriteIds.includes(productId)?favoriteIds.filter(id=>id!==productId):[...favoriteIds,productId];
  try{await updateCustomerFavorites(user.uid,next)}catch(cause){setFavoriteError(cause.message)}
 }
 return <>{favoriteError&&<p className="error" role="alert">{favoriteError}</p>}<div className="product-grid">{products.map(p=><article className="product-card" key={p.id}><Link to={`/products/${p.id}`}><img src={p.imageUrl||'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=80'} alt={p.name?.[lang]||p.name?.sw||'Mchele'}/></Link>{p.isTestData&&<span className="demo-badge">TEST DATA</span>}{user&&profile?.role==='customer'&&<button type="button" className={`favorite-product-button${favoriteIds.includes(p.id)?' is-saved':''}`} aria-label={lang==='sw'?(favoriteIds.includes(p.id)?'Ondoa kwenye vipendwa':'Hifadhi kwenye vipendwa'):(favoriteIds.includes(p.id)?'Remove from favorites':'Save to favorites')} onClick={()=>toggleFavorite(p.id)}><Heart size={17} fill={favoriteIds.includes(p.id)?'currentColor':'none'}/></button>}<div className="product-info"><span className="stock-pill">{p.category||t.products}</span><h3>{p.name?.[lang]||p.name?.sw||p.name||'Mchele'}</h3><b className="price">{money(p.pricePerKg)} <small>/ kg</small></b><Link className="btn small primary" to={`/products/${p.id}`}>{t.details}</Link></div></article>)}</div></>
}
function Products(){const {t}=useApp();const [items,setItems]=useState([]);const [err,setErr]=useState('');useEffect(()=>{if(firebaseReady)listProducts().then(setItems).catch(e=>setErr(e.message));},[]);return <main className="section page"><span className="eyebrow">ALI MCHELE</span><h1>{t.products}</h1><p className="muted">Chagua mchele unaokufaa. Bei zote ni za Tanzania Shillings (TZS).</p>{err&&<p className="error">{err}</p>}{items.length?<ProductGrid products={items}/>:<div className="empty"><Package size={36}/><p>{t.noProducts}</p></div>}</main>}
function ProductDetail(){const {id}=useParams();const {t,lang}=useApp();const [p,setP]=useState(null);const [qty,setQty]=useState(5);useEffect(()=>{if(firebaseReady)listProducts().then(a=>setP(a.find(x=>x.id===id)||null));},[id]);if(!firebaseReady)return <main className="page section"><Notice/></main>;if(!p)return <main className="page section">Bidhaa haijapatikana.</main>;const name=p.name?.[lang]||p.name?.sw||p.name;return <main className="section page detail"><img src={p.imageUrl} alt={name}/><div><span className="stock-pill">{p.available===false?t.out:t.available}</span><h1>{name}</h1><p>{p.description?.[lang]||p.description?.sw||''}</p><h2 className="price">{money(p.pricePerKg)} <small>/ kg</small></h2><label>{t.quantity}<input type="number" min="1" max={p.stockKg||999999} value={qty} onChange={e=>setQty(Math.max(1,Number(e.target.value)))}/></label><p><b>{t.total}: {money(qty*Number(p.pricePerKg))}</b></p><Link className="btn primary" to={`/order/${p.id}?qty=${qty}`}>{t.order}</Link></div></main>}
function AuthPage({mode}){
 const {t,lang}=useApp();
 const nav=useNavigate();
 const [form,setForm]=useState({name:'',email:'',phone:'',password:'',confirm:''});
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const set=(key,value)=>setForm(current=>({...current,[key]:value}));
 const firebaseSetupError=()=>`${authErrorMessage('firebase/not-configured',lang)} ${lang==='sw'?'Vigezo vinavyokosekana:':'Missing variables:'} ${missingFirebaseConfig.join(', ')}`;

 async function submit(event){
  event.preventDefault();
  setError('');
  if(!firebaseReady){setError(firebaseSetupError());return;}
  if(mode==='signup'&&form.password!==form.confirm){setError(authErrorMessage('password/mismatch',lang));return;}
  setBusy(true);
  try{
   if(mode==='signup'){
    const credential=await createUserWithEmailAndPassword(auth,form.email,form.password);
    const newProfile={uid:credential.user.uid,name:form.name,phone:form.phone,email:credential.user.email,photoURL:credential.user.photoURL||'',role:'customer',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
    await setDoc(doc(db,'users',credential.user.uid),newProfile);
    await setDoc(doc(db,'customers',credential.user.uid),newProfile);
    nav('/account',{replace:true});
    return;
   }

   const credential=await signInWithEmailAndPassword(auth,form.email,form.password);
   let profileSnapshot;
   try{
    profileSnapshot=await getDoc(doc(db,'users',credential.user.uid));
   }catch(profileCause){
    await signOut(auth);
    throw profileCause;
   }
   if(!profileSnapshot.exists()){
    await signOut(auth);
    setError(authErrorMessage('profile/missing',lang));
    return;
   }

   const role=profileSnapshot.data().role;
    if(!['customer','seller','manager','director'].includes(role)){
    await signOut(auth);
    setError(authErrorMessage('profile/invalid-role',lang));
    return;
   }
   nav(role==='customer'?'/account':'/admin',{replace:true});
  }catch(cause){
   setError(authErrorMessage(cause,lang));
  }finally{
   setBusy(false);
  }
 }

 async function continueWithGoogle(){
 setError('');
 if(!firebaseReady){setError(firebaseSetupError());return;}
 setBusy(true);
 try{
  const provider=new GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  const credential=await signInWithPopup(auth,provider);
  let googleProfile;
  try{
   googleProfile=await ensureGoogleCustomerProfile(credential.user);
  }catch(cause){
   await signOut(auth);
   if(['permission-denied','unavailable','deadline-exceeded'].includes(cause?.code))throw cause;
   console.error('Google customer profile setup failed:',cause);
   const profileError=new Error('Google customer profile setup failed.');
   profileError.code='profile/create-failed';
   throw profileError;
  }
  if(!['customer','seller','manager','director'].includes(googleProfile.role)){
   await signOut(auth);
   setError(authErrorMessage('profile/invalid-role',lang));
   return;
  }
  nav(googleProfile.role==='customer'?'/account':'/admin',{replace:true});
 }catch(cause){
  setError(authErrorMessage(cause,lang));
 }finally{
  setBusy(false);
 }
 }

 async function resetPassword(){
  if(!firebaseReady){setError(firebaseSetupError());return;}
  if(!form.email){setError(lang==='sw'?'Weka barua pepe kwanza.':'Enter your email address first.');return;}
  try{
   await sendPasswordResetEmail(auth,form.email);
   setError(lang==='sw'?'Barua pepe ya kubadilisha nenosiri imetumwa.':'Password reset email sent.');
  }catch(cause){
   setError(authErrorMessage(cause,lang));
  }
 }

 return <main className="auth-wrap"><div className="auth-art"><div className="brand"><span className="brandmark"><Leaf/></span><span>ALI <b>MCHELE</b><small>KARIBU YAKO</small></span></div><h2>{mode==='login'?'Karibu tena!':'Jiunge na Ali Mchele'}</h2><p>Ubora • Uaminifu • Mafanikio</p></div><form className="auth-card" onSubmit={submit}><span className="eyebrow">ALI MCHELE ACCOUNT</span><h1>{mode==='login'?t.login:t.create}</h1><p className="muted">{mode==='login'?t.signIn:'Jaza taarifa zako kuunda akaunti ya mteja.'}</p>{mode==='signup'&&<><label>{t.fullName}<input required value={form.name} onChange={event=>set('name',event.target.value)}/></label><label>{t.phone}<input required type="tel" value={form.phone} onChange={event=>set('phone',event.target.value)}/></label></>}<label>{t.email}<input required type="email" value={form.email} onChange={event=>set('email',event.target.value)}/></label><label>{t.password}<input required minLength="6" type="password" value={form.password} onChange={event=>set('password',event.target.value)}/></label>{mode==='signup'&&<label>{t.confirm}<input required type="password" value={form.confirm} onChange={event=>set('confirm',event.target.value)}/></label>}{mode==='login'&&<button type="button" className="forgot" onClick={resetPassword}>{t.forgot}</button>}{error&&<p className="error" role="alert">{error}</p>}<button disabled={busy} className="btn primary full">{busy?(lang==='sw'?'Tafadhali subiri...':'Please wait…'):mode==='login'?t.login:t.signup}</button><div className="auth-divider"><span>{lang==='sw'?'au':'or'}</span></div><button className="btn google-button full" disabled={busy} onClick={continueWithGoogle} type="button"><span className="google-mark" aria-hidden="true">G</span>{lang==='sw'?'Endelea na Google':'Continue with Google'}</button><p className="switch-auth">{mode==='login'?t.noAccount:t.hasAccount} <Link to={mode==='login'?'/signup':'/login'}>{mode==='login'?t.signup:t.login}</Link></p></form></main>
}
function OrderForm(){
 const {id}=useParams();
 const {t,lang,user,profile,authLoading,businessSettings}=useApp();
 const [product,setProduct]=useState(null);
 const [form,setForm]=useState({name:'',phone:'',qty:5,location:'',method:'delivery',notes:''});
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 useEffect(()=>{
  if(firebaseReady)listProducts().then(items=>setProduct(items.find(item=>item.id===id)||null)).catch(cause=>setError(cause.message));
 },[id]);
 useEffect(()=>{
  const savedAddress=[profile?.street,profile?.ward,profile?.district,profile?.region].filter(Boolean).join(', ');
  setForm(current=>({
   ...current,
   name:profile?.name||user?.displayName||current.name,
   phone:profile?.phone||current.phone,
   location:savedAddress||current.location
  }));
 },[profile,user]);
 async function submit(event){
  event.preventDefault();
  setMessage('');
  setError('');
  try{
   const result=await createOnlineOrder({
    productId:id,
    quantityKg:Number(form.qty),
    customerName:form.name,
    phone:form.phone,
    deliveryLocation:form.location,
    fulfilment:form.method,
    notes:form.notes,
    customerUid:user?.uid||null
   });
   const productLabel=product?.name?.[lang]||product?.name?.sw||product?.name||'Rice';
   const confirmation=`${lang==='sw'?'Habari Ali Mchele! Naomba kuthibitisha oda yangu.':'Hello Ali Mchele, please confirm my order.'}
${lang==='sw'?'Oda':'Order'}: ${result.orderRef}
${lang==='sw'?'Mteja':'Customer'}: ${form.name}
${lang==='sw'?'Simu':'Phone'}: ${form.phone}
${lang==='sw'?'Bidhaa':'Product'}: ${productLabel}
${lang==='sw'?'Kiasi':'Quantity'}: ${form.qty} kg
${lang==='sw'?'Jumla':'Total'}: ${money(result.total)}
${lang==='sw'?'Eneo':'Address'}: ${form.location}`;
   setMessage(`${lang==='sw'?'Oda imetumwa. Rejea':'Order submitted. Reference'}: ${result.orderRef}`);
   window.open(whatsappUrl(confirmation,businessSettings.whatsappNumber),'_blank','noopener,noreferrer');
  }catch(cause){
   setError(cause.message||'Could not submit the order.');
  }
 }
 const profileMissingDetails=!profile?.name||!(profile?.email||user?.email)||!profile?.phone||!profile?.street||!profile?.ward||!profile?.district||!profile?.region;
 if(user&&(authLoading||(profile?.role==='customer'&&profileMissingDetails))){
  return <main className="section page narrow"><h1>{lang==='sw'?'Kamilisha wasifu wako':'Complete your profile'}</h1><p>{lang==='sw'?'Ongeza simu na anwani ya kufikishiwa kabla ya kuagiza.':'Add your phone number and delivery address before ordering.'}</p><Link className="btn primary" to="/account">{lang==='sw'?'Fungua wasifu':'Open profile'}</Link></main>;
 }
 if(!product)return <main className="section page">{error|| (firebaseReady?(lang==='sw'?'Inapakia bidhaa...':'Loading product…'):(lang==='sw'?'Unganisha Firebase kwanza.':'Connect Firebase first.'))}</main>;
 const productLabel=product.name?.[lang]||product.name?.sw||product.name;
 return <main className="section page narrow"><h1>{t.order}: {productLabel}</h1><p>{lang==='sw'?'Bei':'Price'}: {money(product.pricePerKg)} / kg</p><form className="form-card" onSubmit={submit}>
  <label>{t.fullName}<input required readOnly={Boolean(user)} value={form.name} onChange={event=>setForm({...form,name:event.target.value})}/></label>
  <label>{t.phone}<input required readOnly={Boolean(user)} type="tel" value={form.phone} onChange={event=>setForm({...form,phone:event.target.value})}/></label>
  <label>{t.quantity}<input type="number" min="1" required value={form.qty} onChange={event=>setForm({...form,qty:event.target.value})}/></label>
  <label>{t.delivery}<input required readOnly={Boolean(user)} value={form.location} onChange={event=>setForm({...form,location:event.target.value})}/></label>
  <label>{lang==='sw'?'Njia ya kupokea':'Fulfilment'}<select value={form.method} onChange={event=>setForm({...form,method:event.target.value})}><option value="delivery">{lang==='sw'?'Kufikishiwa':'Delivery'}</option><option value="pickup">{lang==='sw'?'Kujichukulia':'Pickup'}</option></select></label>
  <label>{t.notes}<textarea value={form.notes} onChange={event=>setForm({...form,notes:event.target.value})}/></label>
  <h3>{t.total}: {money(Number(form.qty)*Number(product.pricePerKg))}</h3><button className="btn primary full">{t.submitOrder}</button>
  {error&&<p className="error" role="alert">{error}</p>}{message&&<p className="success" role="status">{message}</p>}
  <small>{lang==='sw'?'Hakuna malipo ya mtandaoni. Oda itathibitishwa na biashara kupitia WhatsApp.':'No online payment is collected. The business will confirm your order through WhatsApp.'}</small>
 </form></main>;
}
function About(){return <main className="section page narrow"><span className="eyebrow">ALI MCHELE</span><h1>Kuhusu Sisi</h1><p>Ali Mchele – Karibu Yako ni biashara ya kuuza na kusambaza mchele kwa rejareja na jumla, iliyopo Dodoma, Tanzania. Dhamira yetu ni kutoa mchele bora, huduma ya kuaminika na uzoefu rahisi wa kuagiza.</p><h2>Ubora • Uaminifu • Mafanikio</h2></main>}
function Contact(){const {businessSettings,lang}=useApp();return <main className="section page narrow"><h1>{lang==='sw'?'Wasiliana Nasi':'Contact Us'}</h1><p>{businessSettings.businessAddress||'Dodoma, Tanzania'}</p>{businessSettings.businessPhone&&<p>{lang==='sw'?'Simu':'Phone'}: {businessSettings.businessPhone}</p>}{businessSettings.businessEmail&&<p>{businessSettings.businessEmail}</p>}<p>{lang==='sw'?'Kwa oda na maswali kuhusu bidhaa, wasiliana nasi kupitia WhatsApp.':'For orders and product questions, contact us on WhatsApp.'}</p><a className="btn primary" href={whatsappUrl('Habari Ali Mchele, naomba maelezo kuhusu bidhaa zenu.',businessSettings.whatsappNumber)} target="_blank" rel="noreferrer"><MessageCircle/> {lang==='sw'?'Fungua WhatsApp':'Open WhatsApp'}</a></main>}
function Protected({children,roles}){
 const {user,profile,profileError,authLoading,lang}=useApp();
 if(authLoading)return <div className="page section">Inapakia...</div>;
 if(!user)return <Navigate to="/login" replace/>;
 if(!profile)return <main className="page section"><p className="error" role="alert">{authErrorMessage(profileError||'profile/missing',lang)}</p><button className="btn outline" onClick={()=>signOut(auth)}>{lang==='sw'?'Toka':'Log out'}</button></main>;
 if(!roles.includes(profile.role))return <Navigate to={profile.role==='customer'?'/account':'/'} replace/>;
 return children;
}
function AdminLayout({children}) {
 const {t,profile,lang,setLang}=useApp();
 const {pathname}=useLocation();
 const [menu,setMenu]=useState(false);
 useEffect(()=>setMenu(false),[pathname]);
 useEffect(()=>{
  function closeOnEscape(event){if(event.key==='Escape')setMenu(false)}
  window.addEventListener('keydown',closeOnEscape);
  return ()=>window.removeEventListener('keydown',closeOnEscape);
 },[]);
 const isSeller=profile?.role==='seller';
 const links=isSeller
  ? [['/admin',LayoutDashboard,t.dashboard],['/admin/orders',ClipboardList,lang==='sw'?'Oda ulizopangiwa':'Assigned orders'],['/admin/pos',ShoppingBag,lang==='sw'?'Mauzo ya POS':'Point of Sale'],['/admin/sales',CircleDollarSign,lang==='sw'?'Historia ya mauzo':'Sales history']]
  : [['/admin',LayoutDashboard,t.dashboard],['/admin/products',Package,t.products],['/admin/orders',ClipboardList,t.orders],['/admin/pos',ShoppingBag,lang==='sw'?'Mauzo ya POS':'Point of Sale'],['/admin/sales',CircleDollarSign,lang==='sw'?'Mauzo ya POS':'POS sales'],['/admin/customers',Users,t.customers],['/admin/inventory',Boxes,t.inventory],['/admin/reports',BarChart3,t.reports],...(profile?.role==='director'?[['/admin/team',Users,'Team access'],['/admin/audit',ClipboardList,'Audit log'],['/admin/settings',SettingsIcon,t.settings]]:[])];
 return (
  <div className="admin-shell">
   {menu&&<button type="button" className="sidebar-backdrop" aria-label={lang==='sw'?'Funga menyu':'Close menu'} onClick={()=>setMenu(false)}/>}
   <aside id="admin-navigation" className={menu?'sidebar show':'sidebar'}>
    <Link to="/" className="brand side-brand"><span className="brandmark"><Leaf/></span><BusinessBrandText/></Link>
    <p className="side-role">{profile?.role==='director'?t.director:profile?.role==='seller'?t.seller:t.manager}</p>
    {links.map(([url,Icon,label])=><NavLink end={url==='/admin'} to={url} key={url} onClick={()=>setMenu(false)}><Icon size={18}/>{label}</NavLink>)}
    <button onClick={()=>signOut(auth)} className="side-logout"><LogOut size={18}/>{t.logout}</button>
   </aside>
   <section className="admin-main">
    <div className="admin-top"><button type="button" className="mobile-toggle admin-menu-toggle" aria-controls="admin-navigation" aria-expanded={menu} aria-label={menu?(lang==='sw'?'Funga menyu':'Close menu'):(lang==='sw'?'Fungua menyu':'Open menu')} onClick={()=>setMenu(value=>!value)}>{menu?<X/>:<Menu/>}</button><span>{t.admin}</span><div className="admin-user"><button type="button" className="lang" onClick={()=>setLang(lang==='sw'?'en':'sw')}>{lang==='sw'?'EN':'SW'}</button><b>{profile?.name||profile?.role}</b></div></div>
    <div className="admin-content">{children}</div>
   </section>
  </div>
 );
}
function AdminHome(){
 const [orders,setOrders]=useState([]),[products,setProducts]=useState([]),[posSales,setPosSales]=useState([]),[error,setError]=useState('');
 const {t}=useApp();
 useEffect(()=>{Promise.all([listAllOrders(),listProducts(),listPosSales()]).then(([nextOrders,nextProducts,nextSales])=>{setOrders(nextOrders);setProducts(nextProducts);setPosSales(nextSales)}).catch(cause=>setError(cause.message))},[]);
 const businessOrders=orders.filter(order=>order.isTestData!==true);
 const businessProducts=products.filter(product=>product.isTestData!==true);
 const businessSales=posSales.filter(sale=>sale.isTestData!==true);
 const total=businessOrders.filter(order=>order.status==='delivered').reduce((sum,order)=>sum+Number(order.total||0),0);
 const posTotal=businessSales.reduce((sum,sale)=>sum+Number(sale.total||0),0);
 return <><div className="page-title"><div><span className="eyebrow">ALI MCHELE</span><h1>{t.dashboard}</h1><p className="muted">Business totals exclude records labeled TEST DATA.</p></div></div>{error&&<p className="error">{error}</p>}<div className="stats"><Stat icon={<ClipboardList/>} title={t.orders} value={businessOrders.length}/><Stat icon={<CircleDollarSign/>} title={`${t.sales} (delivered)`} value={money(total)}/><Stat icon={<ShoppingBag/>} title="POS sales recorded" value={money(posTotal)}/><Stat icon={<Package/>} title={t.products} value={businessProducts.length}/><Stat icon={<Boxes/>} title={t.stock} value={`${businessProducts.reduce((sum,product)=>sum+Number(product.stockKg||0),0)} kg`}/></div><div className="panel"><h2>{t.orders} za hivi karibuni</h2><OrderTable orders={orders.slice(0,8)} compact/></div></>
}
function Stat({icon,title,value}){return <div className="stat-card"><span>{icon}</span><small>{title}</small><b>{value}</b></div>}
function AdminProducts(){
 const {t,lang}=useApp();
 const [items,setItems]=useState([]),[editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const blank={name:{sw:'',en:''},description:{sw:'',en:''},category:'',pricePerKg:'',costPerKg:'',stockKg:'',available:true,imageUrl:''};
 const [f,setF]=useState(blank);
 async function refresh(){setItems(await listProducts())}
 useEffect(()=>{refresh().catch(cause=>setError(cause.message))},[]);
 async function edit(product){
  setError('');
  try{
   const costPerKg=await getProductCost(product.id);
   setEditing(product.id);
   setF({...blank,...product,costPerKg,name:typeof product.name==='string'?{sw:product.name,en:product.name}:product.name,description:typeof product.description==='string'?{sw:product.description,en:product.description}:product.description});
   window.scrollTo({top:0,behavior:'smooth'});
  }catch(cause){setError(cause.message)}
 }
 async function submit(event){
  event.preventDefault();setBusy(true);setError('');
  try{await saveProduct({...f,pricePerKg:Number(f.pricePerKg),costPerKg:Number(f.costPerKg),stockKg:Number(f.stockKg)},editing);setF(blank);setEditing(null);await refresh()}
  catch(cause){setError(cause.message)}finally{setBusy(false)}
 }
 async function image(event){
  const file=event.target.files?.[0];if(!file)return;
  setBusy(true);setError('');
  try{const imageUrl=await uploadImage(file);setF(value=>({...value,imageUrl}))}
  catch(cause){setError(cause.message)}finally{setBusy(false)}
 }
 async function remove(product){
  if(!confirm('Una uhakika unataka kufuta bidhaa hii?'))return;
  setError('');
  try{await removeProduct(product.id);await refresh()}
  catch(cause){setError(cause.message)}
 }
 return <><div className="page-title"><div><span className="eyebrow">MANAGEMENT</span><h1>{t.products}</h1></div></div><form className="panel form-grid" onSubmit={submit}><h2>{editing?'Hariri bidhaa':t.addProduct}</h2><label>Jina (Kiswahili)<input required value={f.name?.sw||''} onChange={event=>setF(value=>({...value,name:{...value.name,sw:event.target.value}}))}/></label><label>Product name (English)<input required value={f.name?.en||''} onChange={event=>setF(value=>({...value,name:{...value.name,en:event.target.value}}))}/></label><label>Category / Aina<input value={f.category||''} onChange={event=>setF({...f,category:event.target.value})}/></label><label>Maelezo (Kiswahili)<textarea value={f.description?.sw||''} onChange={event=>setF(value=>({...value,description:{...value.description,sw:event.target.value}}))}/></label><label>Description (English)<textarea value={f.description?.en||''} onChange={event=>setF(value=>({...value,description:{...value.description,en:event.target.value}}))}/></label><label>Bei ya kuuza kwa kilo (TZS)<input type="number" min="0" step="1" required value={f.pricePerKg} onChange={event=>setF({...f,pricePerKg:event.target.value})}/></label><label>Gharama ya ununuzi kwa kilo (TZS)<input type="number" min="0" step="1" required value={f.costPerKg} onChange={event=>setF({...f,costPerKg:event.target.value})}/></label><label>Stock ya kuanzia (kg)<input type="number" min="0" step="1" required disabled={Boolean(editing)} value={f.stockKg} onChange={event=>setF({...f,stockKg:event.target.value})}/>{editing&&<small>Badilisha stock kupitia ukurasa wa Ghala.</small>}</label><label className="upload-field"><Upload/> Picha ya bidhaa<input type="file" accept="image/*" onChange={image}/></label>{f.imageUrl&&<img className="preview" src={f.imageUrl} alt="Product preview"/>}<label className="check-label"><input type="checkbox" checked={f.available} onChange={event=>setF({...f,available:event.target.checked})}/> Inapatikana</label>{error&&<p className="error span2">{error}</p>}<div className="span2 actions"><button className="btn primary" disabled={busy}>{busy?'Inahifadhi...':t.save}</button>{editing&&<button type="button" className="btn outline" onClick={()=>{setEditing(null);setF(blank)}}>{t.cancel}</button>}</div></form><div className="panel"><h2>Bidhaa zilizopo</h2><div className="table-wrap"><table><thead><tr><th>Picha</th><th>Bidhaa</th><th>Category</th><th>Bei/kg</th><th>Stock kg</th><th>Hali</th><th>Vitendo</th></tr></thead><tbody>{items.map(product=><tr key={product.id}><td><img className="thumb" src={product.imageUrl||''} alt=""/></td><td>{product.name?.[lang]||product.name?.sw}{product.isTestData&&<span className="demo-badge inline">TEST DATA</span>}</td><td>{product.category||'—'}</td><td>{money(product.pricePerKg)}</td><td>{product.stockKg}</td><td>{product.available?'Inapatikana':'Haipatikani'}</td><td><button className="icon-btn" onClick={()=>edit(product)} aria-label="Edit product"><Pencil size={16}/></button><button className="icon-btn danger" onClick={()=>remove(product)} aria-label="Delete product"><Trash2 size={16}/></button></td></tr>)}</tbody></table></div></div></>
}
function OrderTable({orders,compact=false,canAssign=false,sellers=[],onAssigned}){
 const {t,profile,lang}=useApp();
 const availableStatuses={pending:['pending','confirmed','cancelled'],confirmed:['confirmed','processing','cancelled'],processing:['processing','ready','cancelled'],ready:['ready','delivered','cancelled'],delivered:['delivered'],cancelled:['cancelled']};
 const labels={pending:t.pending,confirmed:t.confirmed,processing:t.processing,ready:t.ready,delivered:t.delivered,cancelled:t.cancelled};
 const sellerStatuses={confirmed:['confirmed','processing'],processing:['processing','ready']};
 return <div className="table-wrap"><table><thead><tr><th>Order Ref</th><th>Mteja</th><th>Bidhaa</th><th>Kiasi</th><th>Jumla (TZS)</th><th>{t.status}</th>{!compact&&<th>Chanzo</th>}{profile?.role==='seller'&&<><th>{lang==='sw'?'Anwani':'Address'}</th><th>WhatsApp</th></>}{canAssign&&<th>Seller</th>}</tr></thead><tbody>{orders.map(o=>{const statuses=profile?.role==='seller'?(sellerStatuses[o.status]||[o.status]):(availableStatuses[o.status]||['pending']);const customerPhone=String(o.phone||'').replace(/\D/g,'');const customerMessage=lang==='sw'?`Habari ${o.customerName||''}, tunawasiliana kuhusu oda ${o.orderRef||o.id.slice(0,8)} ya Ali Mchele.`:`Hello ${o.customerName||''}, we are contacting you about Ali Mchele order ${o.orderRef||o.id.slice(0,8)}.`;return <tr key={o.id}><td>{o.orderRef||o.id.slice(0,8)}{o.isTestData&&<span className="demo-badge inline">TEST DATA</span>}</td><td>{o.customerName}</td><td>{o.productName?.sw||o.productName||'—'}</td><td>{o.quantityKg} kg</td><td>{money(o.total)}</td><td><select value={o.status||'pending'} disabled={['delivered','cancelled'].includes(o.status)||statuses.length===1} onChange={async e=>{try{await changeOrderStatus(o.id,e.target.value,auth.currentUser?.uid,profile?.role)}catch(error){window.alert(error.message)}}}>{statuses.map(status=><option key={status} value={status}>{labels[status]||status}</option>)}</select></td>{!compact&&<td>{o.source||'online'}</td>}{profile?.role==='seller'&&<><td>{o.deliveryLocation||'—'}</td><td>{customerPhone.length>=10&&<a href={whatsappUrl(customerMessage,customerPhone)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${o.customerName||'customer'}`}><MessageCircle size={18}/> {o.phone}</a>}</td></>}{canAssign&&<td><select aria-label={`Assign ${o.orderRef||o.id} to Seller`} value={o.sellerUid||''} disabled={['delivered','cancelled'].includes(o.status)} onChange={async e=>{try{await assignOrderToSeller(o.id,e.target.value||null,auth.currentUser.uid);await onAssigned?.()}catch(error){window.alert(error.message)}}}><option value="">{lang==='sw'?'Haijapangiwa':'Unassigned'}</option>{sellers.map(seller=><option key={seller.id} value={seller.id}>{seller.name||seller.email||seller.id}</option>)}</select></td>}</tr>})}</tbody></table></div>
}
function AdminOrders(){
 const {profile,lang}=useApp();
 const isSeller=profile?.role==='seller';
 const [orders,setOrders]=useState([]),[products,setProducts]=useState([]),[sellers,setSellers]=useState([]);
 const [manual,setManual]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [f,setF]=useState({customerName:'',phone:'',productId:'',quantityKg:1});
 async function refresh(){const [nextOrders,nextProducts,nextUsers]=await Promise.all([isSeller?listAssignedOrders(auth.currentUser.uid):listOrders(),listProducts(),isSeller?Promise.resolve([]):listUsers()]);setOrders(nextOrders);setProducts(nextProducts);setSellers(nextUsers.filter(person=>person.role==='seller'))}
 useEffect(()=>{refresh().catch(error=>setError(error.message))},[]);
 async function create(event){
  event.preventDefault();setError('');
  const product=products.find(item=>item.id===f.productId);
  if(!product)return setError('Choose a product first.');
  setBusy(true);
  try{
   await createManualOrder({...f,quantityKg:Number(f.quantityKg),createdBy:auth.currentUser.uid});
   setManual(false);setF({customerName:'',phone:'',productId:'',quantityKg:1});await refresh();
  }catch(cause){setError(cause.message)}finally{setBusy(false)}
 }
 return <><div className="page-title"><div><span className="eyebrow">SALES OPERATIONS</span><h1>{isSeller?(lang==='sw'?'Oda ulizopangiwa':'Assigned orders'):'Oda zote'}</h1></div>{!isSeller&&<button className="btn primary" onClick={()=>setManual(!manual)}><Plus size={17}/> Oda ya dukani / simu</button>}</div>{manual&&<form className="panel form-grid" onSubmit={create}><h2>Ingiza oda ya mkono</h2><label>Jina la mteja<input required value={f.customerName} onChange={e=>setF({...f,customerName:e.target.value})}/></label><label>Namba ya simu<input required type="tel" value={f.phone} onChange={e=>setF({...f,phone:e.target.value})}/></label><label>Bidhaa<select required value={f.productId} onChange={e=>setF({...f,productId:e.target.value})}><option value="">Chagua bidhaa</option>{products.map(p=><option key={p.id} value={p.id}>{p.name?.sw||p.name}</option>)}</select></label><label>Kiasi (kg)<input type="number" min="1" step="1" required value={f.quantityKg} onChange={e=>setF({...f,quantityKg:e.target.value})}/></label><div className="span2"><button className="btn primary" disabled={busy}>{busy?'Inahifadhi...':'Hifadhi oda'}</button></div></form>}{error&&<p className="error">{error}</p>}<div className="panel"><OrderTable orders={orders} canAssign={!isSeller} sellers={sellers} onAssigned={refresh}/></div></>
}
function AdminCustomers(){const [users,setUsers]=useState([]);useEffect(()=>{getDocs(collection(db,'customers')).then(s=>setUsers(s.docs.map(d=>({id:d.id,...d.data()})))).catch(console.error)},[]);return <div className="panel"><h1>Wateja</h1><div className="table-wrap"><table><thead><tr><th>Jina</th><th>Email</th><th>Simu</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>{u.name}{u.isTestData&&<span className="demo-badge inline">TEST DATA</span>}</td><td>{u.email}</td><td>{u.phone}</td></tr>)}</tbody></table></div></div>}
function AdminInventory(){const [items,setItems]=useState([]);useEffect(()=>{listProducts().then(setItems).catch(console.error)},[]);return <div className="panel"><h1>Ghala / Stock</h1><div className="table-wrap"><table><thead><tr><th>Bidhaa</th><th>Stock iliyopo (kg)</th><th>Hali</th></tr></thead><tbody>{items.map(p=><tr key={p.id}><td>{p.name?.sw||p.name}{p.isTestData&&<span className="demo-badge inline">TEST DATA</span>}</td><td>{p.stockKg}</td><td>{Number(p.stockKg)>0?'Inapatikana':'Imeisha'}</td></tr>)}</tbody></table></div><p className="muted">Mabadiliko ya stock yanafanyika kupitia usimamizi wa bidhaa. Rekodi ya stock in/out inaweza kuongezwa kwenye awamu ya inventory ledger.</p></div>}
function AdminReports(){const [orders,setOrders]=useState([]),[expenses,setExpenses]=useState([]),[f,setF]=useState({title:'',amount:''});useEffect(()=>{Promise.all([listOrders(),listExpenses()]).then(([o,e])=>{setOrders(o);setExpenses(e)}).catch(console.error)},[]);const sales=orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+Number(o.total||0),0),cost=expenses.reduce((s,e)=>s+Number(e.amount||0),0);return <><h1>Ripoti za Biashara</h1><div className="stats"><Stat icon={<CircleDollarSign/>} title="Mauzo (TZS)" value={money(sales)}/><Stat icon={<CircleDollarSign/>} title="Matumizi (TZS)" value={money(cost)}/><Stat icon={<BarChart3/>} title="Salio kabla ya gharama nyingine" value={money(sales-cost)}/></div><form className="panel form-grid" onSubmit={async e=>{e.preventDefault();await addExpense({title:f.title,amount:Number(f.amount),createdBy:auth.currentUser.uid});setF({title:'',amount:''});setExpenses(await listExpenses())}}><h2>Ongeza matumizi</h2><label>Maelezo<input required value={f.title} onChange={e=>setF({...f,title:e.target.value})}/></label><label>Kiasi (TZS)<input type="number" min="0" required value={f.amount} onChange={e=>setF({...f,amount:e.target.value})}/></label><div><button className="btn primary">Hifadhi matumizi</button></div></form><div className="panel"><h2>Historia ya matumizi</h2>{expenses.map(e=><p key={e.id}>{e.title} — {money(e.amount)}</p>)}</div></>}
function CustomerAccount(){
 return <CustomerDashboard/>;
}
export default function App(){const {lang,profile}=useApp();return <div className="app" lang={lang}><Notice/><Header/><Routes><Route path="/" element={<Home/>}/><Route path="/products" element={<Products/>}/><Route path="/products/:id" element={<ProductDetail/>}/><Route path="/order/:id" element={<OrderForm/>}/><Route path="/about" element={<About/>}/><Route path="/contact" element={<Contact/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/signup" element={<AuthPage mode="signup"/>}/><Route path="/account" element={<Protected roles={['customer']}><CustomerAccount/></Protected>}/><Route path="/admin/*" element={<Protected roles={['director','manager','seller']}><AdminLayout><Routes><Route index element={profile?.role==='seller'?<SellerOverview/>:<AdminHome/>}/><Route path="products" element={<Protected roles={['manager','director']}><AdminProducts/></Protected>}/><Route path="orders" element={<Protected roles={['seller','manager','director']}><AdminOrders/></Protected>}/><Route path="pos" element={<Protected roles={['seller','manager','director']}><PosScreen/></Protected>}/><Route path="sales" element={<Protected roles={['seller','manager','director']}><PosSalesHistory/></Protected>}/><Route path="customers" element={<Protected roles={['manager','director']}><AdminCustomers/></Protected>}/><Route path="inventory" element={<Protected roles={['manager','director']}><InventoryManagement/></Protected>}/><Route path="reports" element={<Protected roles={['manager','director']}><BusinessReports/></Protected>}/><Route path="team" element={<Protected roles={['director']}><TeamManagement/></Protected>}/><Route path="audit" element={<Protected roles={['director']}><AuditLog/></Protected>}/><Route path="settings" element={<Protected roles={['director']}><BusinessSettings/></Protected>}/></Routes></AdminLayout></Protected>}/><Route path="*" element={<Navigate to="/"/>}/></Routes><Footer/></div>}
