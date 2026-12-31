import { ShoppingBag, MessageSquare } from 'lucide-react';
import { formatINR, useTranslations } from '../lib/i18n.ts';
import type { Language, Product } from '../types.ts';

interface ProductCardProps {
  product: Product;
  lang: Language;
  onSelect: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onEnquire: (product: Product) => void;
}

export function ProductCard({
  product,
  lang,
  onSelect,
  onAddToCart,
  onEnquire,
}: ProductCardProps) {
  const t = useTranslations(lang);
  const stockLabel =
    product.stockQty <= 0
      ? t.catalog.outOfStock
      : product.stockQty <= 6
      ? t.catalog.lowStock
      : t.catalog.inStock;

  return (
    <article className="group flex flex-col rounded-2xl bg-white border border-black/[0.06] overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(17,19,23,0.06)]">
      <button
        type="button"
        onClick={() => onSelect(product.id)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3F4F7] cursor-pointer text-left"
      >
        <img
          src={product.imageUrl}
          alt={`${product.brand.name} ${product.model} ${product.tyreSize}`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="flex flex-1 flex-col p-5 gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280]">
            <span className="font-medium text-[#374151]">{product.brand.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{product.tyreSize}</span>
            <span aria-hidden="true">·</span>
            <span>{product.tubeType === 'TUBELESS' ? 'Tubeless' : 'Tube'}</span>
          </div>
          <button
            type="button"
            onClick={() => onSelect(product.id)}
            className="text-left text-base font-semibold tracking-tight text-[#111317] hover:text-[#0071E3] transition-colors cursor-pointer line-clamp-1"
          >
            {product.model}
          </button>
          <p className="text-xs text-[#6B7280] line-clamp-2 leading-relaxed">
            {lang === 'en' ? product.descriptionEn : product.descriptionTa}
          </p>
        </div>

        <div className="mt-auto pt-3 border-t border-black/[0.06] space-y-3">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-semibold text-[#111317] font-mono tabular-nums">
                  {formatINR(product.finalPrice)}
                </span>
                {product.discountPct > 0 && (
                  <span className="text-xs text-[#9CA3AF] line-through font-mono tabular-nums">
                    {formatINR(product.price)}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#6B7280]">
                {t.catalog.indicativePrice}
                {product.discountPct > 0 ? ` · ${product.discountPct}% ${t.catalog.off}` : ''}
              </p>
            </div>
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                product.stockQty <= 0
                  ? 'text-[#B91C1C]'
                  : product.stockQty <= 6
                  ? 'text-[#B45309]'
                  : 'text-[#15803D]'
              }`}
            >
              {stockLabel}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              disabled={product.stockQty <= 0}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#111317] px-3 text-xs font-medium text-white hover:bg-[#0071E3] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {t.catalog.addToCart}
            </button>
            <button
              type="button"
              onClick={() => onEnquire(product)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-black/10 bg-white px-3 text-xs font-medium text-[#111317] hover:bg-[#F3F4F7] transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {t.catalog.enquire}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
