import { ArrowRight } from 'lucide-react';
import { useTranslations } from '../lib/i18n.ts';
import type { Language, OfferBanner, PageRoute } from '../types.ts';

interface OffersPageProps {
  lang: Language;
  offers: OfferBanner[];
  onNavigate: (route: PageRoute) => void;
}

export function OffersPage({ lang, offers, onNavigate }: OffersPageProps) {
  const t = useTranslations(lang);
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-2 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-[#111317]">{t.home.offersTitle}</h1>
        <p className="text-sm text-[#6B7280]">{t.home.sampleNotice}</p>
      </div>

      {offers.length === 0 ? (
        <div className="rounded-2xl border border-black/[0.07] bg-white p-12 text-center text-sm text-[#6B7280]">
          No active promotional offers at the moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <article
              key={offer.id}
              className="titanium-surface flex flex-col rounded-2xl border border-black/[0.08] p-7 space-y-4"
            >
              {offer.discountLabel && (
                <p className="text-xs font-semibold text-[#0071E3]">{offer.discountLabel}</p>
              )}
              <h2 className="text-xl font-semibold tracking-tight text-[#111317]">
                {lang === 'en' ? offer.titleEn : offer.titleTa}
              </h2>
              <p className="text-sm leading-relaxed text-[#4B5563]">
                {lang === 'en' ? offer.subtitleEn : offer.subtitleTa}
              </p>
              <div className="mt-auto pt-4">
                <button
                  type="button"
                  onClick={() => onNavigate((offer.ctaTarget as PageRoute) || 'catalog')}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#111317] px-5 text-xs font-medium text-white hover:bg-[#0071E3] cursor-pointer"
                >
                  {lang === 'en' ? offer.ctaLabelEn : offer.ctaLabelTa}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
