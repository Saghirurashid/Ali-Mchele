export const DEFAULT_BUSINESS_SETTINGS = {
  businessName: 'ALI MCHELE',
  tagline: 'KARIBU YAKO',
  businessPhone: '',
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '255686347490',
  businessEmail: '',
  businessAddress: 'Dodoma, Tanzania',
  operatingHours: '',
  defaultLanguage: 'sw',
  currency: 'TZS'
};

export function normalizeWhatsAppNumber(value) {
  return String(value || '').replace(/\D/g, '');
}
