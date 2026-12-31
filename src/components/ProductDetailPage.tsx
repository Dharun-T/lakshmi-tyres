import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, MessageSquare, ShoppingBag, Star } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { formatINR, useTranslations } from '../lib/i18n.ts';
import type { Language, Product } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';

interface ProductDetailPageProps {
  productId: string;
  lang: Language;
  onBack: () => void;
  onSelectProduct: (id: string) => void;
  onAddToCart: (product: Product, qty: number) => void;
  onEnquire: (product: Product) => void;
}

export function ProductDetailPage({
  productId,
  lang,
  onBack,
  onSelectProduct,
  onAddToCart,
  onEnquire,
}: ProductDetailPageProps) {
  const t = useTranslations(lang);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);

  // Review form
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  const loadProduct = () => {
    setLoading(true);
    setError('');
    apiRequest<Product>(`/api/products/${productId}`)
      .then((data) => {
        setProduct(data);
        setQty(1);
      })
      .catch((err: any) => setError(err.message || 'Product not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [productId]);

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setReviewSaving(true);
    setReviewMsg('');
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, authorName, rating, comment }),
      });
      setAuthorName('');
      setRating(5);
      setComment('');
      setReviewMsg('Review submitted. Thank you!');
      loadProduct();
    } catch (err: any) {
      setReviewMsg(err.message || 'Unable to submit review');
    } finally {
      setReviewSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="h-[440px] rounded-3xl bg-white border border-black/[0.06] animate-pulse" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0071E3] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.product.backToCatalog}
        </button>
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error || 'Product not found'}
        </div>
      </div>
    );
  }

  const specEntries = Object.entries(product.specifications ?? {});

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-16">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] hover:text-[#111317] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.product.backToCatalog}
      </button>

      {/* Main Contiguous Purchase Module */}
      <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 overflow-hidden rounded-3xl bg-[#F3F4F7] border border-black/[0.06]">
          <img
            src={product.imageUrl}
            alt={`${product.brand.name} ${product.model}`}
            referrerPolicy="no-referrer"
            className="aspect-[4/3] w-full object-cover"
          />
        </div>

        <div className="lg:col-span-5 space-y-6 rounded-3xl bg-white border border-black/[0.07] p-7">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#6B7280]">
              {product.brand.name} · {lang === 'en' ? product.category.nameEn : product.category.nameTa} · Sample
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#111317]">{product.model}</h1>
            <p className="font-mono text-sm text-[#4B5563]">{product.tyreSize}</p>
          </div>

          <p className="text-sm leading-relaxed text-[#4B5563]">
            {lang === 'en' ? product.descriptionEn : product.descriptionTa}
          </p>

          <div className="border-y border-black/[0.07] py-4 flex items-end justify-between">
            <div>
              <div className="flex items-baseline gap-2.5">
                <span className="text-3xl font-semibold font-mono tabular-nums text-[#111317]">
                  {formatINR(product.finalPrice)}
                </span>
                {product.discountPct > 0 && (
                  <span className="text-sm line-through text-[#9CA3AF] font-mono tabular-nums">
                    {formatINR(product.price)}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {t.catalog.indicativePrice}
                {product.discountPct > 0 ? ` · ${product.discountPct}% ${t.catalog.off}` : ''}
              </p>
            </div>
            <span className={`text-xs font-semibold ${product.stockQty > 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
              {product.stockQty > 0 ? `${product.stockQty} ${t.product.unitsAvailable}` : t.catalog.outOfStock}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#F8F9FB] p-3">
              <p className="text-[#6B7280]">{t.product.construction}</p>
              <p className="mt-0.5 font-semibold text-[#111317]">
                {product.tubeType === 'TUBELESS' ? 'Tubeless' : 'Tube Type'}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8F9FB] p-3">
              <p className="text-[#6B7280]">{t.product.vehicle}</p>
              <p className="mt-0.5 font-semibold text-[#111317]">{product.vehicleType}</p>
            </div>
            <div className="rounded-xl bg-[#F8F9FB] p-3">
              <p className="text-[#6B7280]">{t.product.loadSpeed}</p>
              <p className="mt-0.5 font-mono font-semibold text-[#111317]">
                {product.loadIndex || '—'} {product.speedRating || ''}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8F9FB] p-3">
              <p className="text-[#6B7280]">{t.product.warranty}</p>
              <p className="mt-0.5 font-semibold text-[#111317]">{product.warranty}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <select
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="h-11 rounded-lg border border-black/15 bg-white px-3 text-sm font-mono tabular-nums"
              aria-label="Quantity"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n} disabled={n > product.stockQty}>
                  {n}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={product.stockQty <= 0}
              onClick={() => onAddToCart(product, qty)}
              className="flex-1 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#111317] text-sm font-medium text-white hover:bg-[#0071E3] disabled:opacity-40 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" />
              {t.catalog.addToCart}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onEnquire(product)}
            className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-black/15 text-sm font-medium text-[#111317] hover:bg-[#F3F4F7] cursor-pointer"
          >
            <MessageSquare className="h-4 w-4" />
            {t.catalog.enquire}
          </button>
        </div>
      </section>

      {/* Specifications & Reviews */}
      <section className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-black/[0.07] bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#111317]">{t.product.specsTitle}</h2>
          <dl className="divide-y divide-black/[0.06] text-sm">
            <div className="flex justify-between py-2.5">
              <dt className="text-[#6B7280]">SKU</dt>
              <dd className="font-mono text-[#111317]">{product.sku}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#6B7280]">{t.finder.width}</dt>
              <dd className="font-mono text-[#111317]">{product.width} mm</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#6B7280]">{t.finder.aspectRatio}</dt>
              <dd className="font-mono text-[#111317]">{product.aspectRatio}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#6B7280]">{t.finder.rimDiameter}</dt>
              <dd className="font-mono text-[#111317]">{product.rimDiameter}"</dd>
            </div>
            {specEntries.map(([key, val]) => (
              <div key={key} className="flex justify-between py-2.5">
                <dt className="capitalize text-[#6B7280]">{key.replace(/([A-Z])/g, ' $1')}</dt>
                <dd className="text-[#111317] font-medium">{String(val)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-black/[0.07] bg-white p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#111317]">{t.product.reviewsTitle}</h2>
            {(product.reviews ?? []).length === 0 ? (
              <p className="text-sm text-[#6B7280]">No reviews yet for this sample listing.</p>
            ) : (
              <div className="divide-y divide-black/[0.06]">
                {(product.reviews ?? []).map((r) => (
                  <div key={r.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#111317]">{r.authorName}</span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < r.rating ? 'fill-[#0071E3] text-[#0071E3]' : 'text-[#D1D5DB]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#4B5563]">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="rounded-2xl border border-black/[0.07] bg-white p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#111317]">{t.product.writeReview}</h3>
            {reviewMsg && <p className="text-xs text-[#0071E3] font-medium">{reviewMsg}</p>}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={t.product.yourName}
                className="h-10 rounded-lg border border-black/15 px-3 text-sm"
              />
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="h-10 rounded-lg border border-black/15 px-3 text-sm"
                aria-label={t.product.rating}
              >
                <option value={5}>5 / 5 Stars</option>
                <option value={4}>4 / 5 Stars</option>
                <option value={3}>3 / 5 Stars</option>
                <option value={2}>2 / 5 Stars</option>
                <option value={1}>1 / 5 Stars</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.product.comment}
              className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={reviewSaving}
              className="h-10 rounded-lg bg-[#111317] px-5 text-xs font-medium text-white hover:bg-[#0071E3] cursor-pointer"
            >
              {reviewSaving ? 'Saving...' : t.product.submitReview}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {(product.related ?? []).length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-semibold tracking-tight text-[#111317]">{t.product.relatedTitle}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(product.related ?? []).map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                lang={lang}
                onSelect={onSelectProduct}
                onAddToCart={(p) => onAddToCart(p, 1)}
                onEnquire={onEnquire}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
