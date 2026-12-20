import { useEffect, useState } from 'react';
import { auth } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import { DEFAULT_BUSINESS_SETTINGS } from '../config/business';
import { saveBusinessSettings } from '../services/data';

export default function BusinessSettings() {
  const { businessSettings, lang } = useApp();
  const [form, setForm] = useState(DEFAULT_BUSINESS_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setForm({ ...DEFAULT_BUSINESS_SETTINGS, ...businessSettings });
  }, [businessSettings]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await saveBusinessSettings(form, auth.currentUser.uid);
      setNotice(lang === 'sw' ? 'Mipangilio imehifadhiwa.' : 'Business settings saved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save business settings.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel form-grid" onSubmit={submit}>
      <h1>{lang === 'sw' ? 'Mipangilio ya Biashara' : 'Business Settings'}</h1>
      <label>{lang === 'sw' ? 'Jina la biashara' : 'Business name'}<input required value={form.businessName || ''} onChange={(event) => setForm({ ...form, businessName: event.target.value })} /></label>
      <label>{lang === 'sw' ? 'Kauli mbiu' : 'Tagline'}<input value={form.tagline || ''} onChange={(event) => setForm({ ...form, tagline: event.target.value })} /></label>
      <label>{lang === 'sw' ? 'Simu ya biashara' : 'Business phone'}<input type="tel" value={form.businessPhone || ''} onChange={(event) => setForm({ ...form, businessPhone: event.target.value })} /></label>
      <label>WhatsApp ({lang === 'sw' ? 'namba ya kimataifa' : 'international digits'})<input required inputMode="numeric" value={form.whatsappNumber || ''} onChange={(event) => setForm({ ...form, whatsappNumber: event.target.value })} /></label>
      <label>{lang === 'sw' ? 'Barua pepe ya biashara' : 'Business email'}<input type="email" value={form.businessEmail || ''} onChange={(event) => setForm({ ...form, businessEmail: event.target.value })} /></label>
      <label>{lang === 'sw' ? 'Anwani ya biashara' : 'Business address'}<input value={form.businessAddress || ''} onChange={(event) => setForm({ ...form, businessAddress: event.target.value })} /></label>
      <label>{lang === 'sw' ? 'Saa za kazi' : 'Operating hours'}<input value={form.operatingHours || ''} onChange={(event) => setForm({ ...form, operatingHours: event.target.value })} /></label>
      <label>{lang === 'sw' ? 'Lugha ya awali' : 'Default language'}<select value={form.defaultLanguage || 'sw'} onChange={(event) => setForm({ ...form, defaultLanguage: event.target.value })}><option value="sw">Kiswahili</option><option value="en">English</option></select></label>
      <p className="muted span2">{lang === 'sw' ? 'Sarafu ya mfumo imefungwa kuwa TZS.' : 'The application currency is fixed to TZS.'}</p>
      {error && <p className="error span2" role="alert">{error}</p>}
      {notice && <p className="success span2" role="status">{notice}</p>}
      <div className="span2"><button className="btn primary" disabled={busy}>{busy ? (lang === 'sw' ? 'Inahifadhi…' : 'Saving…') : (lang === 'sw' ? 'Hifadhi mipangilio' : 'Save settings')}</button></div>
    </form>
  );
}
