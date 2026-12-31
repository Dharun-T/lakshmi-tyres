import { useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Clock, MessageCircle } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { BUSINESS, buildWhatsAppLink, formatINR, useTranslations } from '../lib/i18n.ts';
import type { Language, ServiceBookingRecord, ServiceItem } from '../types.ts';

interface ServicesPageProps {
  lang: Language;
  services: ServiceItem[];
}

export function ServicesPage({ lang, services }: ServicesPageProps) {
  const t = useTranslations(lang);
  const [selectedServiceId, setSelectedServiceId] = useState(services[0]?.id ?? '');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleType, setVehicleType] = useState('CAR');
  const [registrationNo, setRegistrationNo] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('10:00 AM');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<ServiceBookingRecord | null>(null);

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const booking = await apiRequest<ServiceBookingRecord>('/api/service-bookings', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          phone,
          vehicleType,
          registrationNo,
          serviceId: selectedServiceId || services[0]?.id,
          preferredDate,
          preferredTime,
          notes,
        }),
      });
      setConfirmed(booking);
      setCustomerName('');
      setPhone('');
      setRegistrationNo('');
      setNotes('');
    } catch (err: any) {
      setError(err.message || 'Unable to submit booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-14">
      {/* Header Banner */}
      <section className="graphite-surface overflow-hidden rounded-3xl text-white grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-8 md:p-12 flex flex-col justify-center space-y-4">
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">{t.services.title}</h1>
          <p className="text-sm leading-relaxed text-white/75 max-w-lg">{t.services.subtitle}</p>
          <p className="text-xs text-white/60">{t.services.samplePriceNote}</p>
        </div>
        <div className="lg:col-span-6 min-h-[240px]">
          <img
            src={BUSINESS.serviceBayImage}
            alt="LAKSHMI TYRES alignment and balancing service bay"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* All 9 Services Grid */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {services.map((svc, idx) => {
          const highlights = lang === 'en' ? svc.highlightsEn : svc.highlightsTa;
          const isSelected = (selectedServiceId || services[0]?.id) === svc.id;
          return (
            <article
              key={svc.id}
              className={`flex flex-col rounded-2xl border p-6 bg-white transition-all ${
                isSelected ? 'border-[#0071E3] shadow-sm' : 'border-black/[0.07]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs text-[#9CA3AF]">0{idx + 1}.</span>
                <span className="inline-flex items-center gap-1 text-xs text-[#6B7280] font-mono tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  {svc.durationMins} {t.services.approxMins}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-semibold text-[#111317]">
                {lang === 'en' ? svc.nameEn : svc.nameTa}
              </h2>
              <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                {lang === 'en' ? svc.descriptionEn : svc.descriptionTa}
              </p>

              <ul className="mt-4 space-y-1.5 text-xs text-[#374151]">
                {highlights.map((h) => (
                  <li key={h} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#0071E3]" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-5 flex items-center justify-between border-t border-black/[0.06] mt-5">
                <div className="text-xs text-[#6B7280]">
                  {t.services.startingFrom}{' '}
                  <span className="font-mono font-semibold text-sm text-[#111317] tabular-nums">
                    {formatINR(svc.startingPrice)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedServiceId(svc.id);
                    document.getElementById('service-booking-form')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-xs font-semibold text-[#0071E3] hover:underline cursor-pointer"
                >
                  {t.home.bookService}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Appointment Booking Form */}
      <section
        id="service-booking-form"
        className="rounded-3xl border border-black/[0.08] bg-white p-8 md:p-10 max-w-3xl mx-auto space-y-6"
      >
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#111317]">{t.services.bookTitle}</h2>
          <p className="mt-1 text-xs text-[#6B7280]">{BUSINESS.locationShort} · {BUSINESS.phoneDisplay}</p>
        </div>

        {confirmed ? (
          <div className="rounded-2xl bg-[#F8F9FB] border border-black/[0.06] p-6 text-center space-y-4">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#15803D]" />
            <div>
              <p className="text-sm font-semibold text-[#111317]">{t.services.bookingConfirmed}</p>
              <p className="mt-1 text-xs text-[#6B7280]">{t.services.bookingCode}</p>
              <p className="mt-0.5 font-mono text-lg font-semibold text-[#111317]">
                {confirmed.bookingCode}
              </p>
              <p className="mt-2 text-xs text-[#4B5563]">
                {confirmed.service?.nameEn} · {confirmed.registrationNo} · {confirmed.preferredDate} at {confirmed.preferredTime}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href={buildWhatsAppLink(
                  `Hello LAKSHMI TYRES, my service booking reference is ${confirmed.bookingCode} for ${confirmed.service?.nameEn} (${confirmed.registrationNo}) on ${confirmed.preferredDate} at ${confirmed.preferredTime}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0071E3] px-4 text-xs font-medium text-white"
              >
                <MessageCircle className="h-4 w-4" />
                {t.home.whatsappUs}
              </a>
              <button
                type="button"
                onClick={() => setConfirmed(null)}
                className="h-10 rounded-lg border border-black/15 px-4 text-xs font-medium text-[#111317] cursor-pointer"
              >
                Book Another Service
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleBook} className="space-y-4">
            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200">
                {error}
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium text-[#374151]">
                {t.services.customerName}
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                  placeholder="Enter your name"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#374151]">
                {t.services.phone}
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                  placeholder="+91 9XXXXXXXXX"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#374151]">
                {t.services.vehicleType}
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 bg-white px-3 text-sm"
                >
                  <option value="CAR">Car</option>
                  <option value="SUV">SUV</option>
                  <option value="BIKE">Bike / Scooter</option>
                  <option value="TRUCK">Truck</option>
                  <option value="BUS">Bus</option>
                  <option value="COMMERCIAL">Commercial / LCV</option>
                  <option value="AUTO">Auto</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-[#374151]">
                {t.services.regNo}
                <input
                  required
                  value={registrationNo}
                  onChange={(e) => setRegistrationNo(e.target.value.toUpperCase())}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm font-mono uppercase"
                  placeholder="TN 28 AB 1234"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 text-xs font-medium text-[#374151]">
                {t.services.serviceLabel}
                <select
                  value={selectedServiceId || services[0]?.id || ''}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 bg-white px-3 text-sm"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {lang === 'en' ? s.nameEn : s.nameTa} — {t.services.startingFrom} {formatINR(s.startingPrice)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-[#374151]">
                {t.services.date}
                <input
                  required
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#374151]">
                {t.services.time}
                <select
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 bg-white px-3 text-sm"
                >
                  {['09:30 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM'].map(
                    (slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    )
                  )}
                </select>
              </label>
            </div>
            <label className="block space-y-1 text-xs font-medium text-[#374151]">
              {t.services.notes}
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
                placeholder="Any vibration, steering pull, or tyre size details"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg bg-[#111317] text-sm font-medium text-white hover:bg-[#0071E3] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Booking...' : t.services.submitBooking}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
