import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, getDocs, limit, onSnapshot, query } from 'firebase/firestore';
import { auth, db, firebaseReady } from '../lib/firebase';
import { DEFAULT_BUSINESS_SETTINGS } from '../config/business';
const Ctx=createContext(null);
const dict={
 sw:{home:'Nyumbani',products:'Bidhaa',about:'Kuhusu Sisi',contact:'Wasiliana Nasi',login:'Ingia',signup:'Jisajili',welcome:'Karibu Ali Mchele',hero:'Mchele Bora kwa Familia Yako',heroSub:'Ubora unaouamini, huduma unayostahili. Tunakuletea mchele bora kutoka Dodoma.',shop:'Angalia Bidhaa',order:'Agiza Sasa',featured:'Bidhaa Zetu',location:'Dodoma, Tanzania',price:'Bei',perkg:'kwa kilo',available:'Unapatikana',out:'Umeisha',details:'Maelezo',quantity:'Kiasi (kg)',fullName:'Jina kamili',phone:'Namba ya simu',email:'Barua pepe',password:'Nenosiri',confirm:'Thibitisha nenosiri',remember:'Nikumbuke',forgot:'Umesahau nenosiri?',noAccount:'Huna akaunti?',hasAccount:'Tayari una akaunti?',create:'Fungua akaunti yako',signIn:'Ingia kwenye akaunti yako',dashboard:'Dashibodi',logout:'Toka',orders:'Oda',customers:'Wateja',inventory:'Ghala / Stock',reports:'Ripoti',settings:'Mipangilio',addProduct:'Ongeza bidhaa',save:'Hifadhi',cancel:'Ghairi',status:'Hali',total:'Jumla',actions:'Vitendo',search:'Tafuta',language:'Lugha',admin:'Dashibodi ya Usimamizi',director:'Mkurugenzi',manager:'Meneja',seller:'Muuzaji',customer:'Mteja',noProducts:'Hakuna bidhaa zilizowekwa kwa sasa.',delivery:'Eneo la kufikishiwa',pickup:'Kujichukulia dukani',notes:'Maelezo ya ziada',submitOrder:'Tuma oda',whatsapp:'Wasiliana WhatsApp',manual:'Oda ya dukani / simu',sales:'Mauzo',expenses:'Matumizi',stock:'Stock',source:'Chanzo',pending:'Inasubiri',confirmed:'Imethibitishwa',processing:'Inaandaliwa',ready:'Tayari kuchukuliwa',delivered:'Imewasilishwa',cancelled:'Imefutwa',firebaseChecking:'Inathibitisha muunganisho wa Firebase...',firebaseConnected:'Firebase imeanzishwa na muunganisho wa Firestore umethibitishwa.',firebaseFailed:'Firebase imeanzishwa lakini muunganisho wa Firestore umeshindikana:',firebaseMissing:'Firebase haijaunganishwa bado. Nakili .env.example kuwa .env, kisha jaza Firebase config ili data ihifadhiwe moja kwa moja.'},
 en:{home:'Home',products:'Products',about:'About Us',contact:'Contact Us',login:'Login',signup:'Sign Up',welcome:'Welcome to Ali Mchele',hero:'Quality Rice for Your Family',heroSub:'Quality you can trust, service you deserve. Bringing you quality rice from Dodoma.',shop:'Explore Products',order:'Order Now',featured:'Our Products',location:'Dodoma, Tanzania',price:'Price',perkg:'per kg',available:'Available',out:'Out of Stock',details:'Details',quantity:'Quantity (kg)',fullName:'Full name',phone:'Phone number',email:'Email address',password:'Password',confirm:'Confirm password',remember:'Remember me',forgot:'Forgot password?',noAccount:'Don’t have an account?',hasAccount:'Already have an account?',create:'Create your account',signIn:'Sign in to your account',dashboard:'Dashboard',logout:'Logout',orders:'Orders',customers:'Customers',inventory:'Inventory',reports:'Reports',settings:'Settings',addProduct:'Add product',save:'Save',cancel:'Cancel',status:'Status',total:'Total',actions:'Actions',search:'Search',language:'Language',admin:'Administration Dashboard',director:'Director',manager:'Manager',seller:'Seller',customer:'Customer',noProducts:'No products have been added yet.',delivery:'Delivery location',pickup:'Pick up at shop',notes:'Additional notes',submitOrder:'Submit order',whatsapp:'Contact on WhatsApp',manual:'In-store / phone order',sales:'Sales',expenses:'Expenses',stock:'Stock',source:'Source',pending:'Pending',confirmed:'Confirmed',processing:'Processing',ready:'Ready for Pickup',delivered:'Delivered',cancelled:'Cancelled',firebaseChecking:'Checking Firebase connection...',firebaseConnected:'Firebase initialized and Firestore connection verified.',firebaseFailed:'Firebase initialized, but the Firestore connection failed:',firebaseMissing:'Firebase is not configured. Copy .env.example to .env and add your Firebase Web App settings.'}
};
export function AppProvider({children}){
 const savedLanguage=localStorage.getItem('ali-lang');
 const [lang,setLanguageValue]=useState(savedLanguage==='en'?'en':'sw'); const [languagePreference,setLanguagePreference]=useState(Boolean(savedLanguage)); const [user,setUser]=useState(null); const [profile,setProfile]=useState(null); const [profileError,setProfileError]=useState(null); const [authLoading,setAuthLoading]=useState(firebaseReady); const [businessSettings,setBusinessSettings]=useState(DEFAULT_BUSINESS_SETTINGS);
 const setLang=useCallback((nextLanguage)=>{const next=nextLanguage==='en'?'en':'sw';setLanguageValue(next);setLanguagePreference(true);localStorage.setItem('ali-lang',next);},[]);
 const [firebaseStatus,setFirebaseStatus]=useState(firebaseReady?'checking':'missing');
 useEffect(()=>{if(!languagePreference)setLanguageValue(businessSettings.defaultLanguage==='en'?'en':'sw');},[businessSettings.defaultLanguage,languagePreference]);
 useEffect(()=>{
  if(!firebaseReady)return;
  let active=true;
  getDocs(query(collection(db,'products'),limit(1)))
   .then(()=>{if(active)setFirebaseStatus('connected');})
   .catch(error=>{console.error('Firestore connection check failed:',error);if(active)setFirebaseStatus(error.message);});
  return ()=>{active=false;};
 },[]);
 useEffect(()=>{
  if(!firebaseReady)return;
  return onSnapshot(doc(db,'settings','business'),snapshot=>{
   if(snapshot.exists())setBusinessSettings({...DEFAULT_BUSINESS_SETTINGS,...snapshot.data(),currency:'TZS'});
  },error=>console.error('Business settings subscription failed:',error));
 },[]);
 useEffect(()=>{
  if(!firebaseReady){setAuthLoading(false);return;}
  let authChange=0;
  let unsubscribeProfile;
  const unsubscribe=onAuthStateChanged(auth,currentUser=>{
   const currentChange=++authChange;
   unsubscribeProfile?.();
   unsubscribeProfile=null;
   setAuthLoading(true);
   setUser(currentUser);
   setProfile(null);
   setProfileError(null);
   if(!currentUser){setAuthLoading(false);return;}
   unsubscribeProfile=onSnapshot(doc(db,'users',currentUser.uid),snapshot=>{
    if(currentChange!==authChange)return;
    const nextProfile=snapshot.exists()?snapshot.data():null;
    if(!nextProfile)setProfileError('profile/missing');
    else if(!['customer','seller','manager','director'].includes(nextProfile.role))setProfileError('profile/invalid-role');
    else setProfile(nextProfile);
    setAuthLoading(false);
   },error=>{
    console.error('Customer profile subscription failed:',error);
    if(currentChange===authChange){
     setProfileError(error.code==='permission-denied'?'permission-denied':'profile/read-failed');
     setAuthLoading(false);
    }
   });
  });
  return ()=>{authChange++;unsubscribeProfile?.();unsubscribe();};
 },[]);
 const value=useMemo(()=>({lang,setLang,t:dict[lang],user,profile,profileError,authLoading,firebaseReady,firebaseStatus,businessSettings}),[lang,setLang,user,profile,profileError,authLoading,firebaseReady,firebaseStatus,businessSettings]);
 return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useApp=()=>useContext(Ctx);
