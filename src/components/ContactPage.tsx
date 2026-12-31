import { useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { BUSINESS, useTranslations } from '../lib/i18n.ts';
import type { Language } from '../types.ts';

interface ContactPageProps {
  lang: Language;
}

const MAPS_EMBED_URL = (import.meta.env.VITE_GOOGLE_MAPS_EMBED_URL ?? '').trim();

export function ContactPage({ lang }: ContactPageProps) {
  const t = useTranslations(lang);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({ customerName, phone, email, subject, message }),
      });
      setDone(true);
      setCustomerName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setError(err.message || 'Unable to submit enquiry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-2 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-[#111317]">{t.contact.title}</h1>
        <p className="text-sm text-[#6B7280]">{t.contact.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Location & Contact Details */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-black/[0.08] bg-white p-7 space-y-6">
            <div className="flex items-start gap-3">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#0071E3]" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#6B7280]">{t.contact.addressLabel}</p>
                <p className="text-base font-semibold text-[#111317]">{BUSINESS.name}</p>
                <p className="text-sm text-[#374151]">
                  {lang === 'en' ? BUSINESS.locationShort : BUSINESS.locationTa}
                </p>
                <p className="text-xs text-[#6B7280]">
                  {lang === 'en' ? BUSINESS.addressPlaceholderEn : BUSINESS.addressPlaceholderTa}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-black/[0.06] pt-5">
              <Phone className="mt-1 h-5 w-5 shrink-0 text-[#0071E3]" />
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#6B7280]">{t.contact.phoneLabel}</p>
                <a
                  href={BUSINESS.phoneHref}
                  className="block font-mono text-lg font-semibold text-[#111317] hover:text-[#0071E3]"
                >
                  {BUSINESS.phoneDisplay}
                </a>
                <div className="flex flex-wrap gap-2.5">
                  <a
                    href={BUSINESS.phoneHref}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#111317] px-4 text-xs font-medium text-white hover:bg-[#232730]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call Now
                  </a>
                  <a
                    href={BUSINESS.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0071E3] px-4 text-xs font-medium text-white hover:bg-[#005BB5]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-black/[0.06] pt-5">
              <Clock className="mt-1 h-5 w-5 shrink-0 text-[#0071E3]" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#6B7280]">{t.contact.hoursLabel}</p>
                <p className="text-sm text-[#111317]">{t.contact.hoursValue}</p>
                <p className="text-xs text-[#6B7280]">{t.contact.hoursNote}</p>
              </div>
            </div>
          </div>

          {/* Map / Directions Panel (No invented coordinates) */}
          <div className="rounded-2xl border border-black/[0.08] bg-white overflow-hidden">
            {MAPS_EMBED_URL.startsWith('https://www.google.com/maps/embed') ? (
              <iframe
                title="LAKSHMI TYRES Velur Location Map"
                src={MAPS_EMBED_URL}
                className="h-72 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="p-8 graphite-surface text-white space-y-4">
                <p className="text-xs text-white/65">Google Maps Directions</p>
                <h2 className="text-xl font-semibold">Velur, Namakkal, Tamil Nadu</h2>
                <p className="text-xs leading-relaxed text-white/70">
                  Exact street coordinates are intentionally left blank until confirmed by the shop owner. Open Google Maps below to search or navigate to Velur, Namakkal, or add <span className="font-mono">VITE_GOOGLE_MAPS_EMBED_URL</span> in <span className="font-mono">.env</span> for an inline map frame.
                </p>
                <a
                  href={BUSINESS.mapsSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-xs font-semibold text-[#111317] hover:bg-[#E8F1FC]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t.home.directions}
                </a>
              </div>
            )}
          </div>
        </div>

        {/* General Enquiry Form */}
        <div className="lg:col-span-6 rounded-2xl border border-black/[0.08] bg-white p-7 space-y-5">
          <h2 className="text-xl font-semibold text-[#111317]">{t.contact.enquiryFormTitle}</h2>

          {done ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#15803D]" />
              <p className="text-sm text-[#111317] font-medium">{t.contact.enquirySuccess}</p>
              <button
                type="button"
                onClick={() => setDone(false)}
                className="h-10 rounded-lg border border-black/15 px-5 text-xs font-medium text-[#111317] cursor-pointer"
              >
                Send Another Enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200">
                  {error}
                </p>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-medium text-[#374151]">
                  {t.cart.fullName}
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-[#374151]">
                  {t.cart.phone}
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                {t.cart.emailOptional}
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                {t.contact.subject}
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                  placeholder="Tyre availability, bulk fleet quote, alignment..."
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                {t.contact.message}
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
                  placeholder="Vehicle model, tyre size, or preferred visit time"
                />
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-lg bg-[#111317] text-sm font-medium text-white hover:bg-[#0071E3] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Submitting...' : t.contact.sendEnquiry}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
