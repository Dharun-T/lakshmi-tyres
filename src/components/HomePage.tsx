import { ArrowRight, MapPin, MessageCircle, Phone, Star } from 'lucide-react';
import { BUSINESS, useTranslations } from '../lib/i18n.ts';
import type {
  Brand,
  Language,
  OfferBanner,
  PageRoute,
  Product,
  Review,
  ServiceItem,
} from '../types.ts';
import { ProductCard } from './ProductCard.tsx';

interface HomePageProps {
  lang: Language;
  brands: Brand[];
  featured: Product[];
  latest: Product[];
  offers: OfferBanner[];
  services: ServiceItem[];
  reviews: Review[];
  onNavigate: (route: PageRoute) => void;
  onFilterByBrand: (brandSlug: string) => void;
  onSelectProduct: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onEnquire: (product: Product) => void;
}

export function HomePage({
  lang,
  brands,
  featured,
  latest,
  offers,
  services,
  reviews,
  onNavigate,
  onFilterByBrand,
  onSelectProduct,
  onAddToCart,
  onEnquire,
}: HomePageProps) {
  const t = useTranslations(lang);

  return (
    <div className="space-y-20 pb-20">
      {/* Cinematic Dark Graphite Hero */}
      <section className="graphite-surface text-white overflow-hidden">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-3">
              <img
                src={BUSINESS.logoUrl}
                alt="LAKSHMI TYRES emblem"
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-full object-cover ring-2 ring-white/20 bg-white"
              />
              <div>
                <p className="text-sm font-semibold tracking-tight text-white">{BUSINESS.name}</p>
                <p className="text-xs text-white/65">{t.hero.location}</p>
              </div>
            </div>

            <h1 className="text-[clamp(2.25rem,4.5vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-white">
              {t.hero.headline}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-white/75">
              {t.hero.subheadline}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('catalog')}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0071E3] px-6 text-sm font-medium text-white hover:bg-[#0077ED] transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.hero.shopNow}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="inline-flex h-11 items-center rounded-lg border border-white/20 bg-white/[0.06] px-5 text-sm font-medium text-white hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.hero.exploreServices}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex h-11 items-center rounded-lg px-4 text-sm font-medium text-white/80 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.hero.contact}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <img
                src={BUSINESS.heroImage}
                alt="Flagship radial tyre on brushed titanium wheel"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0D10]/40 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* Transparent Sample Data Notice */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-12">
        <div className="rounded-xl border border-black/[0.06] bg-white px-5 py-3 text-xs text-[#4B5563]">
          {t.home.sampleNotice}
        </div>
      </div>

      {/* Popular Tyre Brands */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#111317]">{t.home.brandsTitle}</h2>
          <p className="mt-1 text-sm text-[#6B7280]">{t.home.brandsSubtitle}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9">
          {brands.map((brand) => (
            <button
              key={brand.id}
              type="button"
              onClick={() => onFilterByBrand(brand.slug)}
              className="flex h-20 flex-col items-center justify-center rounded-xl border border-black/[0.06] bg-white px-3 text-center hover:border-[#0071E3]/40 hover:shadow-sm transition-all cursor-pointer"
            >
              <span className="text-sm font-semibold tracking-tight text-[#111317]">{brand.name}</span>
              <span className="mt-0.5 text-[11px] text-[#9CA3AF]">{brand.country}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#111317]">{t.home.featuredTitle}</h2>
            <p className="mt-1 text-sm text-[#6B7280]">{t.home.featuredSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0071E3] hover:underline cursor-pointer"
          >
            {t.home.viewAll}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.slice(0, 6).map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              lang={lang}
              onSelect={onSelectProduct}
              onAddToCart={onAddToCart}
              onEnquire={onEnquire}
            />
          ))}
        </div>
      </section>

      {/* Tyre Finder Dark Graphite Spotlight */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="graphite-surface rounded-3xl px-8 py-12 md:px-14 md:py-16 text-white flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl space-y-3">
            <h2 className="text-3xl font-semibold tracking-tight">{t.home.finderSpotlightTitle}</h2>
            <p className="text-sm leading-relaxed text-white/75">{t.home.finderSpotlightDesc}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('finder')}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-white px-7 text-sm font-semibold text-[#111317] hover:bg-[#E8F1FC] transition-colors shrink-0 cursor-pointer"
          >
            {t.home.openFinder}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Latest Arrivals */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-2xl font-semibold tracking-tight text-[#111317]">{t.home.latestTitle}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latest.slice(0, 3).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                lang={lang}
                onSelect={onSelectProduct}
                onAddToCart={onAddToCart}
                onEnquire={onEnquire}
              />
            ))}
          </div>
        </section>
      )}

      {/* Services Showcase */}
      <section className="bg-white border-y border-black/[0.06] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-black/[0.06]">
              <img
                src={BUSINESS.serviceBayImage}
                alt="Modern laser wheel alignment service bay"
                referrerPolicy="no-referrer"
                className="h-full min-h-[280px] w-full object-cover"
              />
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <h2 className="text-3xl font-semibold tracking-tight text-[#111317]">
                {t.home.servicesTitle}
              </h2>
              <p className="text-sm leading-relaxed text-[#6B7280]">{t.home.servicesSubtitle}</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-2">
                {services.slice(0, 6).map((svc, idx) => (
                  <div
                    key={svc.id}
                    className="flex items-center gap-2 text-sm text-[#111317] py-1.5 border-b border-black/[0.05]"
                  >
                    <span className="font-mono text-xs text-[#9CA3AF]">0{idx + 1}.</span>
                    <span className="font-medium">{lang === 'en' ? svc.nameEn : svc.nameTa}</span>
                  </div>
                ))}
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#111317] px-6 text-sm font-medium text-white hover:bg-[#0071E3] transition-colors cursor-pointer"
                >
                  {t.home.bookService}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Offers & Highlights */}
      {offers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-2xl font-semibold tracking-tight text-[#111317]">{t.home.offersTitle}</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="titanium-surface flex flex-col rounded-2xl border border-black/[0.07] p-6 space-y-4"
              >
                {offer.discountLabel && (
                  <p className="text-xs font-medium text-[#0071E3]">{offer.discountLabel}</p>
                )}
                <h3 className="text-lg font-semibold text-[#111317]">
                  {lang === 'en' ? offer.titleEn : offer.titleTa}
                </h3>
                <p className="text-sm leading-relaxed text-[#4B5563]">
                  {lang === 'en' ? offer.subtitleEn : offer.subtitleTa}
                </p>
                <div className="mt-auto pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate((offer.ctaTarget as PageRoute) || 'catalog')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111317] hover:text-[#0071E3] cursor-pointer"
                  >
                    {lang === 'en' ? offer.ctaLabelEn : offer.ctaLabelTa}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold tracking-tight text-[#111317]">{t.home.reviewsTitle}</h2>
            <p className="text-xs text-[#6B7280]">{t.home.reviewsSampleNote}</p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {reviews.slice(0, 3).map((review) => (
              <div key={review.id} className="rounded-2xl border border-black/[0.06] bg-white p-6 space-y-3">
                <div className="flex items-center gap-0.5 text-[#111317]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${i < review.rating ? 'fill-[#0071E3] text-[#0071E3]' : 'text-[#D1D5DB]'}`}
                    />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-[#374151]">“{review.comment}”</p>
                <p className="text-xs font-medium text-[#6B7280]">{review.authorName}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Location & Quick Contact */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-black/[0.07] bg-white p-8 md:p-12 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[#111317]">{t.home.visitTitle}</h2>
            <p className="flex items-center gap-2 text-sm text-[#4B5563]">
              <MapPin className="h-4 w-4 shrink-0 text-[#0071E3]" />
              {lang === 'en' ? BUSINESS.locationShort : BUSINESS.locationTa}
            </p>
            <p className="text-xs text-[#6B7280]">
              {lang === 'en' ? BUSINESS.addressPlaceholderEn : BUSINESS.addressPlaceholderTa}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={BUSINESS.phoneHref}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#111317] px-5 text-sm font-medium text-white hover:bg-[#232730]"
            >
              <Phone className="h-4 w-4" />
              {t.home.callNow}
            </a>
            <a
              href={BUSINESS.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0071E3] px-5 text-sm font-medium text-white hover:bg-[#005BB5]"
            >
              <MessageCircle className="h-4 w-4" />
              {t.home.whatsappUs}
            </a>
            <a
              href={BUSINESS.mapsSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center rounded-lg border border-black/15 px-5 text-sm font-medium text-[#111317] hover:bg-[#F3F4F7]"
            >
              {t.home.directions}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
