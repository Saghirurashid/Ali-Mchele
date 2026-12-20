import { useApp } from '../context/AppContext';

export default function BusinessBrandText() {
  const { businessSettings } = useApp();
  const words = String(businessSettings.businessName || 'ALI MCHELE').trim().split(/\s+/).filter(Boolean);
  const emphasis = words.length > 1 ? words.pop() : '';
  const name = words.join(' ');

  return (
    <span>
      {name}
      {emphasis && <b> {emphasis}</b>}
      {businessSettings.tagline && <small>{businessSettings.tagline}</small>}
    </span>
  );
}
