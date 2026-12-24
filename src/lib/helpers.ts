import { MainCategory } from '../types/marketplace';

export function formatPKR(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function categoryLabel(category: MainCategory): string {
  switch (category) {
    case 'grocery':
      return 'Grocery & Kiryana';
    case 'hotel_food':
      return 'Hotels & Food';
    case 'cafes':
      return 'Cafes & Snacks';
  }
}

export function daysUntil(isoDate: string): number {
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) return 999;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function daysSince(isoDate: string): number {
  const past = new Date(isoDate);
  if (Number.isNaN(past.getTime())) return 0;
  const now = new Date();
  return Math.floor((now.getTime() - past.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDateShort(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

export function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function isValidEmailOrPhone(value: string): 'email' | 'phone' | null {
  const trimmed = value.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) return 'email';
  const digits = trimmed.replace(/[\s\-()+]/g, '');
  if (/^\d{10,14}$/.test(digits)) return 'phone';
  return null;
}

/** Validate URLs before binding to src/href attributes */
export function sanitizeUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  if (trimmed.startsWith('data:image/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {
    return '';
  }
  return '';
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic lightweight fallback only when SubtleCrypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export async function hashPassword(password: string, salt?: string): Promise<{ hash: string; salt: string }> {
  const finalSalt =
    salt ||
    (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 18));
  const hash = await sha256Hex(`tata_mp_v1:${finalSalt}:${password}`);
  return { hash, salt: finalSalt };
}

export async function verifyPassword(password: string, salt: string, expectedHash: string): Promise<boolean> {
  const { hash } = await hashPassword(password, salt);
  return hash === expectedHash;
}

/** Resize & compress uploaded image files to a clean base64 data URL so RTDB/localStorage stays light */
export function compressImageFile(file: File, maxWidth = 800, quality = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image data.'));
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / img.width);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function buildKhataMessage(
  lang: 'en' | 'ur' | 'ps',
  customerName: string,
  amountOwed: number,
  shopName: string
): string {
  const formatted = `PKR ${Math.round(amountOwed).toLocaleString('en-PK')}`;
  if (lang === 'ur') {
    return `السلام علیکم ${customerName} صاحب، ${shopName} کی طرف سے یاد دہانی: آپ کے ذمے ${formatted} کا بقایا واجب الادا ہے۔ براہ کرم سہولت کے مطابق جلد ادائیگی فرما دیں۔ شکریہ۔`;
  }
  if (lang === 'ps') {
    return `السلام علیکم ${customerName} صیب، د ${shopName} لخوا یادونه: ستاسو ${formatted} پور (بقایا) پاتې دي. مهرباني وکړئ په مناسب وخت کې یې تادیه کړئ. مننه.`;
  }
  return `Assalam-o-Alaikum ${customerName}, this is a polite reminder from ${shopName}. Your pending credit balance is ${formatted}. Please clear it at your earliest convenience. Thank you!`;
}

export function buildWhatsAppHref(phone: string, message: string): string {
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    digits = `92${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith('3')) {
    digits = `92${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
