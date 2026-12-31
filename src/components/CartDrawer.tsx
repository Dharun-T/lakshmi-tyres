import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { buildWhatsAppLink, formatINR, useTranslations } from '../lib/i18n.ts';
import type { CartItem, CustomerUser, Language, OrderRecord } from '../types.ts';

interface CartDrawerProps {
  open: boolean;
  lang: Language;
  items: CartItem[];
  customer: CustomerUser | null;
  customerToken: string | null;
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemove: (productId: string) => void;
  onClearCart: () => void;
  onBrowse: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

export function CartDrawer({
  open,
  lang,
  items,
  customer,
  customerToken,
  onClose,
  onUpdateQty,
  onRemove,
  onClearCart,
  onBrowse,
  onOrderCreated,
}: CartDrawerProps) {
  const t = useTranslations(lang);
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [customerName, setCustomerName] = useState(customer?.name ?? '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone ?? '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email ?? '');
  const [fulfillmentType, setFulfillmentType] = useState<'SHOP_PICKUP' | 'DELIVERY'>('SHOP_PICKUP');
  const [paymentMethod, setPaymentMethod] = useState<'PAY_AT_SHOP' | 'COD'>('PAY_AT_SHOP');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  if (!open) return null;

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const total = items.reduce((sum, i) => sum + i.product.finalPrice * i.quantity, 0);
  const discount = Math.max(0, subtotal - total);

  const handleClose = () => {
    if (step === 'success') setStep('cart');
    setError('');
    onClose();
  };

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const order = await apiRequest<OrderRecord>(
        '/api/orders',
        {
          method: 'POST',
          body: JSON.stringify({
            customerName: customerName || customer?.name || '',
            customerPhone: customerPhone || customer?.phone || '',
            customerEmail: customerEmail || customer?.email || '',
            fulfillmentType,
            paymentMethod,
            shippingAddress: fulfillmentType === 'DELIVERY' ? shippingAddress : '',
            notes,
            items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
          }),
        },
        customerToken
      );
      setConfirmedOrder(order);
      onClearCart();
      onOrderCreated(order);
      setStep('success');
    } catch (err: any) {
      setError(err.message || 'Could not place order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-l border-black/[0.08]">
        <div className="flex items-center justify-between border-b border-black/[0.07] px-6 py-4">
          <h2 className="text-base font-semibold text-[#111317]">
            {step === 'success' ? t.cart.orderSuccess : t.cart.title}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-black/[0.05] cursor-pointer"
            aria-label="Close cart"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'success' && confirmedOrder ? (
            <div className="space-y-5 py-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#15803D]" />
              <div>
                <p className="text-xs text-[#6B7280]">{t.cart.orderIdLabel}</p>
                <p className="mt-1 font-mono text-xl font-semibold text-[#111317] tabular-nums">
                  {confirmedOrder.orderNumber}
                </p>
                <p className="mt-2 text-xs text-[#6B7280]">
                  {confirmedOrder.fulfillmentType === 'SHOP_PICKUP' ? t.cart.pickup : t.cart.delivery} ·{' '}
                  {confirmedOrder.paymentMethod === 'PAY_AT_SHOP' ? t.cart.payAtShop : t.cart.cod}
                </p>
              </div>

              <div className="rounded-xl bg-[#F8F9FB] border border-black/[0.06] p-4 text-left space-y-2 text-xs">
                {confirmedOrder.items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-2">
                    <span className="text-[#374151]">
                      {item.quantity} × {item.brandSnapshot} {item.titleSnapshot} ({item.sizeSnapshot})
                    </span>
                    <span className="font-mono tabular-nums font-medium text-[#111317]">
                      {formatINR(item.lineTotal)}
                    </span>
                  </div>
                ))}
                <div className="border-t border-black/[0.08] pt-2 flex justify-between font-semibold text-sm text-[#111317]">
                  <span>{t.cart.total}</span>
                  <span className="font-mono tabular-nums">{formatINR(confirmedOrder.grandTotal)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <a
                  href={buildWhatsAppLink(
                    `Hello LAKSHMI TYRES, I placed order ${confirmedOrder.orderNumber} for ${formatINR(
                      confirmedOrder.grandTotal
                    )} (${confirmedOrder.paymentMethod}). Please confirm availability.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full h-11 items-center justify-center gap-2 rounded-lg bg-[#0071E3] text-sm font-medium text-white hover:bg-[#005BB5]"
                >
                  <MessageCircle className="h-4 w-4" />
                  {t.cart.whatsappConfirm}
                </a>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full h-11 rounded-lg border border-black/10 text-sm font-medium text-[#111317] hover:bg-[#F3F4F7] cursor-pointer"
                >
                  {t.cart.continueShopping}
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center py-12">
              <p className="text-sm text-[#6B7280]">{t.cart.empty}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowse();
                }}
                className="h-10 rounded-lg bg-[#111317] px-5 text-xs font-medium text-white hover:bg-[#0071E3] cursor-pointer"
              >
                {t.cart.browseTyres}
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex gap-3 rounded-xl border border-black/[0.06] p-3 bg-[#FAFAFC]"
                >
                  <img
                    src={product.imageUrl}
                    alt={product.model}
                    referrerPolicy="no-referrer"
                    className="h-20 w-24 rounded-lg object-cover bg-white shrink-0"
                  />
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#6B7280]">{product.brand.name}</p>
                        <p className="text-sm font-semibold text-[#111317] truncate">{product.model}</p>
                        <p className="text-[11px] font-mono text-[#6B7280]">{product.tyreSize}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(product.id)}
                        className="p-1 text-[#9CA3AF] hover:text-red-600 cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <div className="inline-flex items-center rounded-lg border border-black/10 bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, quantity - 1)}
                          className="h-7 w-7 inline-flex items-center justify-center hover:bg-black/[0.04] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-mono tabular-nums">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, Math.min(product.stockQty, quantity + 1))}
                          className="h-7 w-7 inline-flex items-center justify-center hover:bg-black/[0.04] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold font-mono tabular-nums text-[#111317]">
                        {formatINR(product.finalPrice * quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4">
              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200">
                  {error}
                </p>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#111317]">{t.cart.fulfillment}</p>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#F1F3F7] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('SHOP_PICKUP')}
                    className={`h-9 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      fulfillmentType === 'SHOP_PICKUP' ? 'bg-white text-[#111317] shadow-sm' : 'text-[#6B7280]'
                    }`}
                  >
                    {t.cart.pickup}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('DELIVERY')}
                    className={`h-9 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      fulfillmentType === 'DELIVERY' ? 'bg-white text-[#111317] shadow-sm' : 'text-[#6B7280]'
                    }`}
                  >
                    {t.cart.delivery}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#111317]">{t.cart.paymentMethod}</p>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#F1F3F7] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('PAY_AT_SHOP')}
                    className={`h-9 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      paymentMethod === 'PAY_AT_SHOP' ? 'bg-white text-[#111317] shadow-sm' : 'text-[#6B7280]'
                    }`}
                  >
                    {t.cart.payAtShop}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`h-9 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      paymentMethod === 'COD' ? 'bg-white text-[#111317] shadow-sm' : 'text-[#6B7280]'
                    }`}
                  >
                    {t.cart.cod}
                  </button>
                </div>
              </div>

              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                {t.cart.fullName}
                <input
                  required
                  value={customerName || customer?.name || ''}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-10 rounded-lg border border-black/15 px-3 text-sm text-[#111317]"
                  placeholder="Enter your name"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                {t.cart.phone}
                <input
                  required
                  value={customerPhone || customer?.phone || ''}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full h-10 rounded-lg border border-black/15 px-3 text-sm text-[#111317]"
                  placeholder="+91 9XXXXXXXXX"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                {t.cart.emailOptional}
                <input
                  type="email"
                  value={customerEmail || customer?.email || ''}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full h-10 rounded-lg border border-black/15 px-3 text-sm text-[#111317]"
                  placeholder="you@example.com"
                />
              </label>

              {fulfillmentType === 'DELIVERY' && (
                <label className="block space-y-1 text-xs font-medium text-[#374151]">
                  {t.cart.address}
                  <textarea
                    required
                    rows={2}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm text-[#111317]"
                    placeholder="Street, area, Velur / Namakkal, pincode"
                  />
                </label>
              )}

              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                {t.cart.notes}
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full h-10 rounded-lg border border-black/15 px-3 text-sm text-[#111317]"
                  placeholder="Vehicle model or preferred pickup time"
                />
              </label>
            </form>
          )}
        </div>

        {items.length > 0 && step !== 'success' && (
          <div className="border-t border-black/[0.07] bg-[#F8F9FB] px-6 py-4 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#6B7280]">
                <span>{t.cart.subtotal}</span>
                <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#15803D]">
                  <span>{t.cart.discount}</span>
                  <span className="font-mono tabular-nums">-{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-black/[0.06] text-sm font-semibold text-[#111317]">
                <span>{t.cart.total}</span>
                <span className="font-mono tabular-nums">{formatINR(total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full h-11 rounded-lg bg-[#111317] text-sm font-medium text-white hover:bg-[#0071E3] transition-colors cursor-pointer"
              >
                {t.cart.checkout}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="h-11 rounded-lg border border-black/10 bg-white px-4 text-sm font-medium text-[#374151] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 h-11 rounded-lg bg-[#0071E3] text-sm font-medium text-white hover:bg-[#005BB5] disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Placing order...' : t.cart.placeOrder}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
