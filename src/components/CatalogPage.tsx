import { useEffect, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { useTranslations } from '../lib/i18n.ts';
import type { Brand, Category, FilterMeta, Language, Product } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';

interface CatalogPageProps {
  lang: Language;
  mode: 'catalog' | 'finder';
  categories: Category[];
  brands: Brand[];
  filterMeta: FilterMeta | null;
  initialBrandSlug?: string;
  initialCategorySlug?: string;
  onSelectProduct: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onEnquire: (product: Product) => void;
}

const VEHICLE_TYPES = ['CAR', 'SUV', 'BIKE', 'TRUCK', 'BUS', 'COMMERCIAL'];

const QUICK_SIZES = [
  { label: '205/55 R16', width: '205', aspectRatio: '55', rimDiameter: '16' },
  { label: '215/60 R17', width: '215', aspectRatio: '60', rimDiameter: '17' },
  { label: '195/55 R16', width: '195', aspectRatio: '55', rimDiameter: '16' },
  { label: '100/90 R17', width: '100', aspectRatio: '90', rimDiameter: '17' },
];

export function CatalogPage({
  lang,
  mode,
  categories,
  brands,
  filterMeta,
  initialBrandSlug = '',
  initialCategorySlug = '',
  onSelectProduct,
  onAddToCart,
  onEnquire,
}: CatalogPageProps) {
  const t = useTranslations(lang);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(initialCategorySlug);
  const [brand, setBrand] = useState(initialBrandSlug);
  const [vehicleType, setVehicleType] = useState('');
  const [tubeType, setTubeType] = useState('');
  const [width, setWidth] = useState('');
  const [aspectRatio, setAspectRatio] = useState('');
  const [rimDiameter, setRimDiameter] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('featured');
  const [showFilters, setShowFilters] = useState(mode === 'finder');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setBrand(initialBrandSlug);
  }, [initialBrandSlug]);

  useEffect(() => {
    setCategory(initialCategorySlug);
  }, [initialCategorySlug]);

  useEffect(() => {
    if (mode === 'finder') setShowFilters(true);
  }, [mode]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (category) params.set('category', category);
    if (brand) params.set('brand', brand);
    if (vehicleType) params.set('vehicleType', vehicleType);
    if (tubeType) params.set('tubeType', tubeType);
    if (width) params.set('width', width);
    if (aspectRatio) params.set('aspectRatio', aspectRatio);
    if (rimDiameter) params.set('rimDiameter', rimDiameter);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sort) params.set('sort', sort);

    setLoading(true);
    setError('');
    const timer = setTimeout(() => {
      apiRequest<Product[]>(`/api/products?${params.toString()}`)
        .then((data) => {
          if (!cancelled) setProducts(data);
        })
        .catch((err: any) => {
          if (!cancelled) setError(err.message || 'Failed to load products');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, category, brand, vehicleType, tubeType, width, aspectRatio, rimDiameter, maxPrice, sort]);

  const resetAll = () => {
    setSearch('');
    setCategory('');
    setBrand('');
    setVehicleType('');
    setTubeType('');
    setWidth('');
    setAspectRatio('');
    setRimDiameter('');
    setMaxPrice('');
    setSort('featured');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-[#111317]">
          {mode === 'finder' ? t.finder.title : t.catalog.title}
        </h1>
        <p className="text-sm text-[#6B7280] max-w-2xl">
          {mode === 'finder' ? t.finder.subtitle : t.catalog.subtitle}
        </p>
      </div>

      {/* Category Segmented Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#ECEEF2] p-1.5">
        <button
          type="button"
          onClick={() => setCategory('')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
            category === '' ? 'bg-white text-[#111317] shadow-sm' : 'text-[#4B5563] hover:text-[#111317]'
          }`}
        >
          {t.catalog.allCategories}
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.slug)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
              category === cat.slug ? 'bg-white text-[#111317] shadow-sm' : 'text-[#4B5563] hover:text-[#111317]'
            }`}
          >
            {lang === 'en' ? cat.nameEn : cat.nameTa}
          </button>
        ))}
      </div>

      {/* Search & Controls Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.catalog.searchPlaceholder}
            className="h-11 w-full rounded-lg border border-black/10 bg-white pl-10 pr-4 text-sm text-[#111317] focus:border-[#0071E3]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-black/10 bg-white px-4 text-xs font-medium text-[#111317] hover:bg-[#F3F4F7] cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Tyre Finder
          </button>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-11 rounded-lg border border-black/10 bg-white px-3 text-xs font-medium text-[#111317]"
            aria-label={t.catalog.sortLabel}
          >
            <option value="featured">{t.catalog.sortFeatured}</option>
            <option value="latest">{t.catalog.sortLatest}</option>
            <option value="price_asc">{t.catalog.sortPriceLow}</option>
            <option value="price_desc">{t.catalog.sortPriceHigh}</option>
            <option value="discount">{t.catalog.sortDiscount}</option>
          </select>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[#6B7280] hover:text-[#111317] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.catalog.resetFilters}
          </button>
        </div>
      </div>

      {/* Expandable Precision Tyre Finder */}
      {showFilters && (
        <section className="rounded-2xl border border-black/[0.08] bg-white p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-7">
            <label className="space-y-1 text-xs font-medium text-[#374151]">
              {t.finder.vehicleType}
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/15 bg-white px-2.5 text-sm text-[#111317]"
              >
                <option value="">{t.finder.any}</option>
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {vt}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#374151]">
              {t.finder.brand}
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/15 bg-white px-2.5 text-sm text-[#111317]"
              >
                <option value="">{t.finder.any}</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#374151]">
              {t.finder.width}
              <select
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/15 bg-white px-2.5 text-sm font-mono text-[#111317]"
              >
                <option value="">{t.finder.any}</option>
                {(filterMeta?.widths ?? []).map((w) => (
                  <option key={w} value={String(w)}>
                    {w}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#374151]">
              {t.finder.aspectRatio}
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/15 bg-white px-2.5 text-sm font-mono text-[#111317]"
              >
                <option value="">{t.finder.any}</option>
                {(filterMeta?.aspectRatios ?? []).map((a) => (
                  <option key={a} value={String(a)}>
                    {a}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#374151]">
              {t.finder.rimDiameter}
              <select
                value={rimDiameter}
                onChange={(e) => setRimDiameter(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/15 bg-white px-2.5 text-sm font-mono text-[#111317]"
              >
                <option value="">{t.finder.any}</option>
                {(filterMeta?.rimDiameters ?? []).map((r) => (
                  <option key={r} value={String(r)}>
                    R{r}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#374151]">
              {t.finder.tubeType}
              <select
                value={tubeType}
                onChange={(e) => setTubeType(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/15 bg-white px-2.5 text-sm text-[#111317]"
              >
                <option value="">{t.finder.any}</option>
                <option value="TUBELESS">Tubeless</option>
                <option value="TUBE">Tube</option>
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#374151]">
              {t.finder.maxPrice}
              <input
                type="number"
                min={0}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="e.g. 10000"
                className="h-10 w-full rounded-lg border border-black/15 px-3 text-sm font-mono text-[#111317]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/[0.06] text-xs">
            <span className="text-[#6B7280]">{t.finder.quickSizes}:</span>
            {QUICK_SIZES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setWidth(s.width);
                  setAspectRatio(s.aspectRatio);
                  setRimDiameter(s.rimDiameter);
                }}
                className="rounded-md border border-black/10 bg-[#F8F9FB] px-2.5 py-1 font-mono text-[11px] font-medium text-[#111317] hover:border-[#0071E3] hover:text-[#0071E3] cursor-pointer"
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Result Count */}
      <div className="flex items-center justify-between text-xs text-[#6B7280]">
        <p className="font-mono tabular-nums">
          {products.length} {t.catalog.showingCount} · {t.catalog.sampleLabel}
        </p>
      </div>

      {/* Product Grid */}
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[390px] rounded-2xl bg-white border border-black/[0.05] animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-black/[0.07] bg-white p-12 text-center space-y-4">
          <p className="text-sm text-[#4B5563]">{t.catalog.noResults}</p>
          <button
            type="button"
            onClick={resetAll}
            className="h-10 rounded-lg bg-[#111317] px-5 text-xs font-medium text-white hover:bg-[#0071E3] cursor-pointer"
          >
            {t.catalog.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              lang={lang}
              onSelect={onSelectProduct}
              onAddToCart={onAddToCart}
              onEnquire={onEnquire}
            />
          ))}
        </div>
      )}
    </div>
  );
}
