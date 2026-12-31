import { useState, type FormEvent } from 'react';
import { X, CheckCircle2, MessageCircle } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { buildWhatsAppLink, useTranslations } from '../lib/i18n.ts';
import type { Language, Product } from '../types.ts';

interface EnquiryModalProps {
  product: Product | null;
  lang: Language;
  onClose: () => void;
}

export function EnquiryModal({ product, lang, onClose }: EnquiryModalProps) {
  const t = useTranslations(lang);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState(
    product
      ? `Interested in ${product.brand.name} ${product.model} (${product.tyreSize}). Please share live price and fitment availability at Velur.`
      : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  if (!product) return null;

  const subject = `Enquiry: ${product.brand.name} ${product.model} (${product.tyreSize})`;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          phone,
          email,
          productId: product.id,
          subject,
          message,
        }),
      });
      setDone(true);
    } catch (err: any) {
      setError(err.message || 'Unable to submit enquiry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-black/[0.08]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-[#111317]">{t.product.enquireTitle}</h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {product.brand.name} {product.model} · <span className="font-mono">{product.tyreSize}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-black/[0.05] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {done ? (
          <div className="mt-6 space-y-4 text-center py-4">
            <CheckCircle2 className="h-10 w-10 text-[#15803D] mx-auto" />
            <p className="text-sm text-[#111317] font-medium">{t.contact.enquirySuccess}</p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <a
                href={buildWhatsAppLink(`${subject} — ${message} (${customerName}, ${phone})`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0071E3] px-4 text-xs font-medium text-white hover:bg-[#005BB5]"
              >
                <MessageCircle className="h-4 w-4" />
                {t.home.whatsappUs}
              </a>
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-lg border border-black/10 px-4 text-xs font-medium text-[#111317] hover:bg-[#F3F4F7] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200">
                {error}
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium text-[#374151]">
                {t.cart.fullName}
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-10 rounded-lg border border-black/15 px-3 text-sm text-[#111317] focus:border-[#0071E3]"
                  placeholder="Enter your name"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#374151]">
                {t.cart.phone}
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 rounded-lg border border-black/15 px-3 text-sm text-[#111317] focus:border-[#0071E3]"
                  placeholder="+91 9XXXXXXXXX"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs font-medium text-[#374151]">
              {t.cart.emailOptional}
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 rounded-lg border border-black/15 px-3 text-sm text-[#111317] focus:border-[#0071E3]"
                placeholder="you@example.com"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium text-[#374151]">
              {t.contact.message}
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm text-[#111317] focus:border-[#0071E3]"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <a
                href={buildWhatsAppLink(`${subject} — ${message}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="mr-auto inline-flex h-10 items-center gap-1.5 text-xs font-medium text-[#0071E3] hover:underline"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-lg border border-black/10 px-4 text-xs font-medium text-[#374151] hover:bg-[#F3F4F7] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-10 rounded-lg bg-[#111317] px-5 text-xs font-medium text-white hover:bg-[#0071E3] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Sending...' : t.contact.sendEnquiry}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
