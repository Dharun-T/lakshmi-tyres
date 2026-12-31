import { useState } from 'react';
import { Menu, ShoppingBag, User, X } from 'lucide-react';
import { BUSINESS, useTranslations } from '../lib/i18n.ts';
import type { Language, PageRoute } from '../types.ts';

interface NavbarProps {
  route: PageRoute;
  lang: Language;
  cartCount: number;
  isCustomerSignedIn: boolean;
  onNavigate: (route: PageRoute) => void;
  onToggleLang: () => void;
  onOpenCart: () => void;
}

export function Navbar({
  route,
  lang,
  cartCount,
  isCustomerSignedIn,
  onNavigate,
  onToggleLang,
  onOpenCart,
}: NavbarProps) {
  const t = useTranslations(lang);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ key: PageRoute; label: string }> = [
    { key: 'catalog', label: t.nav.tyres },
    { key: 'finder', label: t.nav.finder },
    { key: 'services', label: t.nav.services },
    { key: 'offers', label: t.nav.offers },
    { key: 'contact', label: t.nav.contact },
  ];

  const handleNav = (target: PageRoute) => {
    setMobileOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 glass-nav border-b border-black/[0.07]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Crest + Single-Line Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img
            src={BUSINESS.logoUrl}
            alt="LAKSHMI TYRES emblem"
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-full object-cover ring-1 ring-black/10 bg-white"
          />
          <span className="text-[15px] font-semibold tracking-tight text-[#111317] whitespace-nowrap shrink-0">
            LAKSHMI TYRES
          </span>
        </button>

        {/* Zone 2: 5 Concise Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5563]">
          {navItems.map((item) => {
            const active = route === item.key || (item.key === 'catalog' && route === 'product');
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNav(item.key)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                  active ? 'text-[#111317] font-semibold' : 'hover:text-[#111317]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#0071E3] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language + Account + Primary Cart Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="h-9 px-3 rounded-lg text-xs font-medium text-[#374151] hover:bg-black/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Toggle language between English and Tamil"
          >
            {lang === 'en' ? 'தமிழ்' : 'English'}
          </button>

          <button
            type="button"
            onClick={() => handleNav('account')}
            className={`hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer shrink-0 ${
              route === 'account' || isCustomerSignedIn
                ? 'bg-[#E8F1FC] text-[#0071E3]'
                : 'text-[#374151] hover:bg-black/[0.05]'
            }`}
            title={t.nav.account}
            aria-label={t.nav.account}
          >
            <User className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#111317] px-3.5 text-xs font-medium text-white hover:bg-[#232730] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">{t.nav.cart}</span>
            <span className="font-mono tabular-nums text-[11px] opacity-90">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg text-[#111317] hover:bg-black/[0.05] cursor-pointer shrink-0"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-black/[0.07] bg-white/95 backdrop-blur-xl px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNav(item.key)}
              className="flex w-full min-h-[44px] items-center rounded-lg px-3 text-left text-sm font-medium text-[#111317] hover:bg-black/[0.04]"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 mt-2 border-t border-black/[0.06] flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleNav('account')}
              className="flex-1 min-h-[44px] rounded-lg bg-[#F1F3F7] text-sm font-medium text-[#111317]"
            >
              {t.nav.account}
            </button>
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="flex-1 min-h-[44px] rounded-lg border border-black/10 text-sm font-medium text-[#374151]"
            >
              {t.nav.admin}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
