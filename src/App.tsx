import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './components/HomePage.tsx';
import { CatalogPage } from './components/CatalogPage.tsx';
import { ProductDetailPage } from './components/ProductDetailPage.tsx';
import { ServicesPage } from './components/ServicesPage.tsx';
import { OffersPage } from './components/OffersPage.tsx';
import { ContactPage } from './components/ContactPage.tsx';
import { AccountPage } from './components/AccountPage.tsx';
import { AdminPage } from './components/AdminPage.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { EnquiryModal } from './components/EnquiryModal.tsx';
import { apiRequest } from './lib/api.ts';
import type {
  AdminUser,
  Brand,
  CartItem,
  Category,
  CustomerUser,
  FilterMeta,
  Language,
  OfferBanner,
  PageRoute,
  Product,
  Review,
  ServiceItem,
} from './types.ts';

export default function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [initialBrandSlug, setInitialBrandSlug] = useState('');
  const [initialCategorySlug, setInitialCategorySlug] = useState('');
  const [lang, setLang] = useState<Language>('en');

  // Server data
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [latest, setLatest] = useState<Product[]>([]);
  const [offers, setOffers] = useState<OfferBanner[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filterMeta, setFilterMeta] = useState<FilterMeta | null>(null);
  const [loadError, setLoadError] = useState('');

  // Cart & modals
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [enquiryProduct, setEnquiryProduct] = useState<Product | null>(null);
  const [cartNotice, setCartNotice] = useState('');

  // In-memory auth tokens (never stored in localStorage)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  const loadStoreData = useCallback(async () => {
    setLoadError('');
    try {
      const [cats, brs, feat, lat, offs, svcs, revs, meta] = await Promise.all([
        apiRequest<Category[]>('/api/categories'),
        apiRequest<Brand[]>('/api/brands'),
        apiRequest<Product[]>('/api/products?featured=true'),
        apiRequest<Product[]>('/api/products?latest=true'),
        apiRequest<OfferBanner[]>('/api/offers'),
        apiRequest<ServiceItem[]>('/api/services'),
        apiRequest<Review[]>('/api/reviews'),
        apiRequest<FilterMeta>('/api/filters/meta'),
      ]);
      setCategories(cats);
      setBrands(brs);
      setFeatured(feat);
      setLatest(lat);
      setOffers(offs);
      setServices(svcs);
      setReviews(revs);
      setFilterMeta(meta);
    } catch (err: any) {
      setLoadError(err.message || 'Unable to connect to store backend.');
    }
  }, []);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

  const navigate = (target: PageRoute) => {
    if (target !== 'catalog') {
      setInitialBrandSlug('');
      setInitialCategorySlug('');
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterByBrand = (brandSlug: string) => {
    setInitialBrandSlug(brandSlug);
    setInitialCategorySlug('');
    setRoute('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (productId: string) => {
    setSelectedProductId(productId);
    setRoute('product');
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(product.stockQty, i.quantity + qty) }
            : i
        );
      }
      return [...prev, { product, quantity: Math.min(product.stockQty, qty) }];
    });
    setCartNotice(
      lang === 'en'
        ? `Added ${product.brand.name} ${product.model} to cart`
        : `${product.brand.name} ${product.model} கூடையில் சேர்க்கப்பட்டது`
    );
    setTimeout(() => setCartNotice(''), 2200);
  };

  const handleUpdateQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) => prev.map((i) => (i.product.id === productId ? { ...i, quantity: qty } : i)));
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#111317]">
      <Navbar
        route={route}
        lang={lang}
        cartCount={cartCount}
        isCustomerSignedIn={Boolean(customerToken)}
        onNavigate={navigate}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'ta' : 'en'))}
        onOpenCart={() => setCartOpen(true)}
      />

      {loadError && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-center text-xs text-red-700">
          {loadError}
        </div>
      )}

      {cartNotice && (
        <div className="fixed bottom-5 right-5 z-40 rounded-xl bg-[#111317] px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          {cartNotice}
        </div>
      )}

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            lang={lang}
            brands={brands}
            featured={featured}
            latest={latest}
            offers={offers}
            services={services}
            reviews={reviews}
            onNavigate={navigate}
            onFilterByBrand={handleFilterByBrand}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onEnquire={setEnquiryProduct}
          />
        )}

        {(route === 'catalog' || route === 'finder') && (
          <CatalogPage
            lang={lang}
            mode={route}
            categories={categories}
            brands={brands}
            filterMeta={filterMeta}
            initialBrandSlug={initialBrandSlug}
            initialCategorySlug={initialCategorySlug}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onEnquire={setEnquiryProduct}
          />
        )}

        {route === 'product' && selectedProductId && (
          <ProductDetailPage
            productId={selectedProductId}
            lang={lang}
            onBack={() => navigate('catalog')}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onEnquire={setEnquiryProduct}
          />
        )}

        {route === 'services' && <ServicesPage lang={lang} services={services} />}

        {route === 'offers' && (
          <OffersPage lang={lang} offers={offers} onNavigate={navigate} />
        )}

        {route === 'contact' && <ContactPage lang={lang} />}

        {route === 'account' && (
          <AccountPage
            lang={lang}
            customer={customerUser}
            customerToken={customerToken}
            onAuthChange={(token, user) => {
              setCustomerToken(token);
              setCustomerUser(user);
            }}
          />
        )}

        {route === 'admin' && (
          <AdminPage
            adminToken={adminToken}
            adminUser={adminUser}
            onAdminAuth={(token, admin) => {
              setAdminToken(token);
              setAdminUser(admin);
            }}
            onDataChanged={loadStoreData}
          />
        )}
      </main>

      <Footer lang={lang} onNavigate={navigate} />

      <CartDrawer
        open={cartOpen}
        lang={lang}
        items={cart}
        customer={customerUser}
        customerToken={customerToken}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onBrowse={() => navigate('catalog')}
        onOrderCreated={() => loadStoreData()}
      />

      <EnquiryModal
        product={enquiryProduct}
        lang={lang}
        onClose={() => setEnquiryProduct(null)}
      />
    </div>
  );
}
