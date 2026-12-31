import { MapPin, Phone, MessageCircle, ShieldCheck } from 'lucide-react';
import { BUSINESS, useTranslations } from '../lib/i18n.ts';
import type { Language, PageRoute } from '../types.ts';

interface FooterProps {
  lang: Language;
  onNavigate: (route: PageRoute) => void;
}

export function Footer({ lang, onNavigate }: FooterProps) {
  const t = useTranslations(lang);
  return (
    <footer className="border-t border-black/[0.07] bg-white text-[#4B5563]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={BUSINESS.logoUrl}
                alt="LAKSHMI TYRES crest"
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-full object-cover ring-1 ring-black/10 bg-white"
              />
              <div>
                <p className="text-base font-semibold tracking-tight text-[#111317]">
                  {BUSINESS.name}
                </p>
                <p className="text-xs text-[#6B7280]">{t.footer.tagline}</p>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7280]" />
                <span>{lang === 'en' ? BUSINESS.locationShort : BUSINESS.locationTa}</span>
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={BUSINESS.phoneHref}
                  className="inline-flex items-center gap-1.5 font-medium text-[#111317] hover:text-[#0071E3] transition-colors font-mono tabular-nums text-[13px]"
                >
                  <Phone className="h-4 w-4" />
                  {BUSINESS.phoneDisplay}
                </a>
                <a
                  href={BUSINESS.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0071E3] hover:underline"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#111317]">{t.footer.shop}</p>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate('catalog')} className="hover:text-[#111317] cursor-pointer">
                  {t.nav.tyres}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('finder')} className="hover:text-[#111317] cursor-pointer">
                  {t.nav.finder}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('offers')} className="hover:text-[#111317] cursor-pointer">
                  {t.nav.offers}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('services')} className="hover:text-[#111317] cursor-pointer">
                  {t.nav.services}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#111317]">{t.footer.support}</p>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate('contact')} className="hover:text-[#111317] cursor-pointer">
                  {t.nav.contact}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('account')} className="hover:text-[#111317] cursor-pointer">
                  {t.nav.account}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="inline-flex items-center gap-1.5 text-[#374151] hover:text-[#0071E3] cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {t.footer.adminPortal}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-black/[0.06] pt-6 text-xs text-[#6B7280] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {t.footer.rights}</p>
          <p>{t.footer.disclaimer}</p>
        </div>
      </div>
    </footer>
  );
}
