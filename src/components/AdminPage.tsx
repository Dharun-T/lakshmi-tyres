import { useEffect, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LogOut, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { BUSINESS, formatINR } from '../lib/i18n.ts';
import type {
  AdminUser,
  Brand,
  Category,
  CustomerUser,
  EnquiryRecord,
  OfferBanner,
  OrderRecord,
  Product,
  ServiceBookingRecord,
} from '../types.ts';

interface AdminPageProps {
  adminToken: string | null;
  adminUser: AdminUser | null;
  onAdminAuth: (token: string | null, admin: AdminUser | null) => void;
  onDataChanged: () => void;
}

type AdminTab = 'overview' | 'products' | 'taxonomy' | 'orders' | 'bookings' | 'enquiries' | 'offers' | 'customers';

interface AdminStats {
  totalProducts: number;
  lowStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  totalBookings: number;
  newEnquiries: number;
  totalCustomers: number;
  revenueTotal: number;
  brandBreakdown: Array<{ name: string; products: number }>;
}

export function AdminPage({ adminToken, adminUser, onAdminAuth, onDataChanged }: AdminPageProps) {
  const [setupState, setSetupState] = useState<{
    envPasscodeConfigured: boolean;
    needsBootstrap: boolean;
  } | null>(null);

  // Auth forms
  const [setupName, setSetupName] = useState('Administrator');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [bookings, setBookings] = useState<ServiceBookingRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [offers, setOffers] = useState<OfferBanner[]>([]);
  const [customers, setCustomers] = useState<CustomerUser[]>([]);
  const [toast, setToast] = useState('');

  // New Product form
  const [pSku, setPSku] = useState('');
  const [pModel, setPModel] = useState('');
  const [pBrandId, setPBrandId] = useState('');
  const [pCategoryId, setPCategoryId] = useState('');
  const [pVehicleType, setPVehicleType] = useState('CAR');
  const [pTubeType, setPTubeType] = useState('TUBELESS');
  const [pSize, setPSize] = useState('205/55 R16');
  const [pWidth, setPWidth] = useState('205');
  const [pAspect, setPAspect] = useState('55');
  const [pRim, setPRim] = useState('16');
  const [pPrice, setPPrice] = useState('7200');
  const [pDiscount, setPDiscount] = useState('5');
  const [pStock, setPStock] = useState('10');
  const [pWarranty, setPWarranty] = useState('5 Years Manufacturing');
  const [pDescEn, setPDescEn] = useState('');
  const [pDescTa, setPDescTa] = useState('');
  const [pImageUrl, setPImageUrl] = useState(BUSINESS.tyreImages.CAR);
  const [uploading, setUploading] = useState(false);

  // Taxonomy forms
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatTa, setNewCatTa] = useState('');
  const [newBrandSlug, setNewBrandSlug] = useState('');
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandCountry, setNewBrandCountry] = useState('India');

  // Offer form
  const [offerTitleEn, setOfferTitleEn] = useState('');
  const [offerTitleTa, setOfferTitleTa] = useState('');
  const [offerSubEn, setOfferSubEn] = useState('');
  const [offerSubTa, setOfferSubTa] = useState('');
  const [offerLabel, setOfferLabel] = useState('');

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  useEffect(() => {
    apiRequest<{ envPasscodeConfigured: boolean; needsBootstrap: boolean }>('/api/admin/bootstrap-status')
      .then(setSetupState)
      .catch(() => setSetupState({ envPasscodeConfigured: false, needsBootstrap: false }));
  }, []);

  const refreshAll = async (token: string) => {
    const [st, prods, cats, brs, ords, bks, enqs, offs, custs] = await Promise.all([
      apiRequest<AdminStats>('/api/admin/stats', {}, token),
      apiRequest<Product[]>('/api/admin/products', {}, token),
      apiRequest<Category[]>('/api/categories'),
      apiRequest<Brand[]>('/api/brands'),
      apiRequest<OrderRecord[]>('/api/admin/orders', {}, token),
      apiRequest<ServiceBookingRecord[]>('/api/admin/bookings', {}, token),
      apiRequest<EnquiryRecord[]>('/api/admin/enquiries', {}, token),
      apiRequest<OfferBanner[]>('/api/admin/offers', {}, token),
      apiRequest<CustomerUser[]>('/api/admin/customers', {}, token),
    ]);
    setStats(st);
    setProducts(prods);
    setCategories(cats);
    setBrands(brs);
    setOrders(ords);
    setBookings(bks);
    setEnquiries(enqs);
    setOffers(offs);
    setCustomers(custs);
    if (!pBrandId && brs[0]) setPBrandId(brs[0].id);
    if (!pCategoryId && cats[0]) setPCategoryId(cats[0].id);
  };

  useEffect(() => {
    if (!adminToken) return;
    refreshAll(adminToken).catch((err) => {
      console.error(err);
      onAdminAuth(null, null);
    });
  }, [adminToken]);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; admin: AdminUser }>('/api/admin/bootstrap', {
        method: 'POST',
        body: JSON.stringify({ name: setupName, email: setupEmail, password: setupPassword }),
      });
      setSetupState({ envPasscodeConfigured: false, needsBootstrap: false });
      onAdminAuth(res.token, res.admin);
      setSetupPassword('');
    } catch (err: any) {
      setAuthError(err.message || 'Admin setup failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; admin: AdminUser }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      onAdminAuth(res.token, res.admin);
      setLoginPassword('');
    } catch (err: any) {
      setAuthError(err.message || 'Sign in failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUploadImage = async (file: File | undefined) => {
    if (!file || !adminToken) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest<{ url: string }>('/api/admin/uploads', { method: 'POST', body: fd }, adminToken);
      setPImageUrl(res.url);
      flash('Image uploaded to /uploads');
    } catch (err: any) {
      flash(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    try {
      await apiRequest(
        '/api/admin/products',
        {
          method: 'POST',
          body: JSON.stringify({
            sku: pSku,
            model: pModel,
            brandId: pBrandId,
            categoryId: pCategoryId,
            vehicleType: pVehicleType,
            tubeType: pTubeType,
            tyreSize: pSize,
            width: Number(pWidth),
            aspectRatio: Number(pAspect),
            rimDiameter: Number(pRim),
            price: Number(pPrice),
            discountPct: Number(pDiscount),
            stockQty: Number(pStock),
            warranty: pWarranty,
            descriptionEn: pDescEn,
            descriptionTa: pDescTa || pDescEn,
            imageUrl: pImageUrl,
            isFeatured: false,
            isLatest: true,
            isSample: false,
            active: true,
          }),
        },
        adminToken
      );
      setPSku('');
      setPModel('');
      setPDescEn('');
      setPDescTa('');
      await refreshAll(adminToken);
      onDataChanged();
      flash('Product added');
    } catch (err: any) {
      flash(err.message || 'Failed to add product');
    }
  };

  const handleQuickUpdate = async (id: string, price: number, stockQty: number) => {
    if (!adminToken) return;
    await apiRequest(`/api/admin/products/${id}/quick`, { method: 'PATCH', body: JSON.stringify({ price, stockQty }) }, adminToken);
    await refreshAll(adminToken);
    onDataChanged();
    flash('Price & inventory updated');
  };

  const handleDeleteProduct = async (id: string) => {
    if (!adminToken) return;
    await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' }, adminToken);
    await refreshAll(adminToken);
    onDataChanged();
    flash('Product deleted');
  };

  if (!adminToken) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl border border-black/[0.08] bg-white p-8 space-y-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#111317] text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[#111317]">Admin Portal</h1>
              <p className="text-xs text-[#6B7280]">LAKSHMI TYRES Store Management</p>
            </div>
          </div>

          {authError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200">{authError}</p>
          )}

          {setupState?.needsBootstrap ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <p className="text-xs text-[#4B5563] leading-relaxed">
                First-run setup: Create the administrator account below. Once saved, this setup form locks permanently. (Or set <span className="font-mono">ADMIN_PASSCODE</span> in <span className="font-mono">.env</span>.)
              </p>
              <input
                required
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                placeholder="Admin Name"
                className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
              />
              <input
                required
                type="email"
                value={setupEmail}
                onChange={(e) => setSetupEmail(e.target.value)}
                placeholder="Admin Email"
                className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
              />
              <input
                required
                minLength={8}
                type="password"
                value={setupPassword}
                onChange={(e) => setSetupPassword(e.target.value)}
                placeholder="Create Password (min 8 chars)"
                className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-lg bg-[#0071E3] text-sm font-medium text-white cursor-pointer"
              >
                {authBusy ? 'Initializing...' : 'Initialize Admin Account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <input
                type="email"
                required={!setupState?.envPasscodeConfigured}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={setupState?.envPasscodeConfigured ? 'Admin Email (optional for passcode)' : 'Admin Email'}
                className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
              />
              <input
                required
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Admin Password / Passcode"
                className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-lg bg-[#111317] text-sm font-medium text-white hover:bg-[#0071E3] cursor-pointer"
              >
                {authBusy ? 'Signing in...' : 'Sign In to Admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111317]">Admin Dashboard</h1>
          <p className="text-xs text-[#6B7280]">
            Signed in as {adminUser?.name} ({adminUser?.email})
          </p>
        </div>
        <div className="flex items-center gap-3">
          {toast && <span className="text-xs font-medium text-[#0071E3]">{toast}</span>}
          <button
            type="button"
            onClick={() => onAdminAuth(null, null)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-black/15 bg-white px-4 text-xs font-medium text-[#111317] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#ECEEF2] p-1.5">
        {([
          ['overview', 'Overview'],
          ['products', 'Products & Inventory'],
          ['taxonomy', 'Brands & Categories'],
          ['orders', `Orders (${orders.length})`],
          ['bookings', `Services (${bookings.length})`],
          ['enquiries', `Enquiries (${enquiries.length})`],
          ['offers', 'Offers'],
          ['customers', `Customers (${customers.length})`],
        ] as Array<[AdminTab, string]>).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              tab === key ? 'bg-white text-[#111317] shadow-sm' : 'text-[#4B5563] hover:text-[#111317]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-black/[0.07] bg-white p-5">
              <p className="text-xs text-[#6B7280]">Total Products</p>
              <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#111317]">{stats.totalProducts}</p>
              <p className="text-[11px] text-[#B45309] mt-0.5">{stats.lowStockProducts} low stock (≤6)</p>
            </div>
            <div className="rounded-2xl border border-black/[0.07] bg-white p-5">
              <p className="text-xs text-[#6B7280]">Orders</p>
              <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#111317]">{stats.totalOrders}</p>
              <p className="text-[11px] text-[#6B7280] mt-0.5">{stats.pendingOrders} pending</p>
            </div>
            <div className="rounded-2xl border border-black/[0.07] bg-white p-5">
              <p className="text-xs text-[#6B7280]">Service Bookings</p>
              <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#111317]">{stats.totalBookings}</p>
              <p className="text-[11px] text-[#6B7280] mt-0.5">{stats.newEnquiries} new enquiries</p>
            </div>
            <div className="rounded-2xl border border-black/[0.07] bg-white p-5">
              <p className="text-xs text-[#6B7280]">Order Value (Non-Cancelled)</p>
              <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#111317]">
                {formatINR(stats.revenueTotal)}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-0.5">{stats.totalCustomers} registered customers</p>
            </div>
          </div>

          <div className="rounded-2xl border border-black/[0.07] bg-white p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#111317]">Catalogue Distribution by Brand</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.brandBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="products" fill="#0071E3" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS & INVENTORY */}
      {tab === 'products' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateProduct} className="rounded-2xl border border-black/[0.08] bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111317] inline-flex items-center gap-2">
              <Plus className="h-4 w-4" /> Add New Tyre Product
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              <input required value={pSku} onChange={(e) => setPSku(e.target.value)} placeholder="SKU" className="h-10 rounded-lg border border-black/15 px-3 text-sm font-mono" />
              <input required value={pModel} onChange={(e) => setPModel(e.target.value)} placeholder="Model Name" className="h-10 rounded-lg border border-black/15 px-3 text-sm" />
              <select value={pBrandId} onChange={(e) => setPBrandId(e.target.value)} className="h-10 rounded-lg border border-black/15 bg-white px-3 text-sm">
                {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <select value={pCategoryId} onChange={(e) => setPCategoryId(e.target.value)} className="h-10 rounded-lg border border-black/15 bg-white px-3 text-sm">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
              </select>
              <select value={pVehicleType} onChange={(e) => setPVehicleType(e.target.value)} className="h-10 rounded-lg border border-black/15 bg-white px-3 text-sm">
                {['CAR', 'SUV', 'BIKE', 'TRUCK', 'BUS', 'COMMERCIAL'].map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              <select value={pTubeType} onChange={(e) => setPTubeType(e.target.value)} className="h-10 rounded-lg border border-black/15 bg-white px-3 text-sm">
                <option value="TUBELESS">Tubeless</option>
                <option value="TUBE">Tube</option>
              </select>
              <input required value={pSize} onChange={(e) => setPSize(e.target.value)} placeholder="Size (e.g. 205/55 R16)" className="h-10 rounded-lg border border-black/15 px-3 text-sm font-mono" />
              <div className="grid grid-cols-3 gap-2">
                <input required type="number" value={pWidth} onChange={(e) => setPWidth(e.target.value)} placeholder="W" className="h-10 rounded-lg border border-black/15 px-2 text-xs font-mono" />
                <input required type="number" value={pAspect} onChange={(e) => setPAspect(e.target.value)} placeholder="AR" className="h-10 rounded-lg border border-black/15 px-2 text-xs font-mono" />
                <input required type="number" value={pRim} onChange={(e) => setPRim(e.target.value)} placeholder="R" className="h-10 rounded-lg border border-black/15 px-2 text-xs font-mono" />
              </div>
              <input required type="number" value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="Price (₹)" className="h-10 rounded-lg border border-black/15 px-3 text-sm font-mono" />
              <input type="number" value={pDiscount} onChange={(e) => setPDiscount(e.target.value)} placeholder="Discount %" className="h-10 rounded-lg border border-black/15 px-3 text-sm font-mono" />
              <input required type="number" value={pStock} onChange={(e) => setPStock(e.target.value)} placeholder="Stock Qty" className="h-10 rounded-lg border border-black/15 px-3 text-sm font-mono" />
              <input required value={pWarranty} onChange={(e) => setPWarranty(e.target.value)} placeholder="Warranty" className="h-10 rounded-lg border border-black/15 px-3 text-sm" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input required value={pDescEn} onChange={(e) => setPDescEn(e.target.value)} placeholder="English Description" className="h-10 rounded-lg border border-black/15 px-3 text-sm" />
              <input value={pDescTa} onChange={(e) => setPDescTa(e.target.value)} placeholder="Tamil Description (optional)" className="h-10 rounded-lg border border-black/15 px-3 text-sm" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input value={pImageUrl} onChange={(e) => setPImageUrl(e.target.value)} placeholder="Image URL" className="h-10 flex-1 min-w-[200px] rounded-lg border border-black/15 px-3 text-xs font-mono" />
              <label className="inline-flex h-10 items-center gap-2 rounded-lg border border-black/15 bg-[#F8F9FB] px-4 text-xs font-medium text-[#111317] cursor-pointer hover:bg-[#ECEEF2]">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleUploadImage(e.target.files?.[0])}
                />
              </label>
              <button type="submit" className="h-10 rounded-lg bg-[#0071E3] px-5 text-xs font-medium text-white cursor-pointer">
                Save Product
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-black/[0.08] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-black/[0.07] bg-[#F8F9FB] text-[#6B7280]">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Size</th>
                  <th className="p-3">Price (₹)</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {products.map((p) => (
                  <ProductRow
                    key={p.id}
                    product={p}
                    onQuickUpdate={handleQuickUpdate}
                    onDelete={handleDeleteProduct}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BRANDS & CATEGORIES */}
      {tab === 'taxonomy' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-black/[0.08] bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111317]">Categories</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiRequest('/api/admin/categories', { method: 'POST', body: JSON.stringify({ slug: newCatSlug, nameEn: newCatEn, nameTa: newCatTa }) }, adminToken);
                setNewCatSlug(''); setNewCatEn(''); setNewCatTa('');
                await refreshAll(adminToken); onDataChanged(); flash('Category added');
              }}
              className="grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              <input required value={newCatSlug} onChange={(e) => setNewCatSlug(e.target.value)} placeholder="slug" className="h-9 rounded-lg border border-black/15 px-2.5 text-xs font-mono" />
              <input required value={newCatEn} onChange={(e) => setNewCatEn(e.target.value)} placeholder="English Name" className="h-9 rounded-lg border border-black/15 px-2.5 text-xs" />
              <input required value={newCatTa} onChange={(e) => setNewCatTa(e.target.value)} placeholder="Tamil Name" className="h-9 rounded-lg border border-black/15 px-2.5 text-xs" />
              <button type="submit" className="sm:col-span-3 h-9 rounded-lg bg-[#111317] text-xs font-medium text-white cursor-pointer">Add Category</button>
            </form>
            <div className="divide-y divide-black/[0.06] text-xs">
              {categories.map((c) => (
                <div key={c.id} className="py-2 flex items-center justify-between">
                  <span><strong className="text-[#111317]">{c.nameEn}</strong> · {c.nameTa}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiRequest(`/api/admin/categories/${c.id}`, { method: 'DELETE' }, adminToken);
                        await refreshAll(adminToken); onDataChanged();
                      } catch (err: any) { flash(err.message); }
                    }}
                    className="text-red-600 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111317]">Brands</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiRequest('/api/admin/brands', { method: 'POST', body: JSON.stringify({ slug: newBrandSlug, name: newBrandName, country: newBrandCountry }) }, adminToken);
                setNewBrandSlug(''); setNewBrandName('');
                await refreshAll(adminToken); onDataChanged(); flash('Brand added');
              }}
              className="grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              <input required value={newBrandSlug} onChange={(e) => setNewBrandSlug(e.target.value)} placeholder="slug" className="h-9 rounded-lg border border-black/15 px-2.5 text-xs font-mono" />
              <input required value={newBrandName} onChange={(e) => setNewBrandName(e.target.value)} placeholder="Brand Name" className="h-9 rounded-lg border border-black/15 px-2.5 text-xs" />
              <input value={newBrandCountry} onChange={(e) => setNewBrandCountry(e.target.value)} placeholder="Country" className="h-9 rounded-lg border border-black/15 px-2.5 text-xs" />
              <button type="submit" className="sm:col-span-3 h-9 rounded-lg bg-[#111317] text-xs font-medium text-white cursor-pointer">Add Brand</button>
            </form>
            <div className="divide-y divide-black/[0.06] text-xs">
              {brands.map((b) => (
                <div key={b.id} className="py-2 flex items-center justify-between">
                  <span><strong className="text-[#111317]">{b.name}</strong> · {b.country}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiRequest(`/api/admin/brands/${b.id}`, { method: 'DELETE' }, adminToken);
                        await refreshAll(adminToken); onDataChanged();
                      } catch (err: any) { flash(err.message); }
                    }}
                    className="text-red-600 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="overflow-x-auto rounded-2xl border border-black/[0.08] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.07] bg-[#F8F9FB] text-[#6B7280]">
              <tr>
                <th className="p-3">Order ID</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Payment / Mode</th>
                <th className="p-3">Total</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {orders.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-[#6B7280]">No orders yet.</td></tr>}
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="p-3 font-mono font-semibold text-[#111317]">{o.orderNumber}</td>
                  <td className="p-3">{o.customerName}<br /><span className="text-[#6B7280] font-mono">{o.customerPhone}</span></td>
                  <td className="p-3">{o.paymentMethod} · {o.fulfillmentType}</td>
                  <td className="p-3 font-mono tabular-nums font-semibold">{formatINR(o.grandTotal)}</td>
                  <td className="p-3">
                    <select
                      value={o.status}
                      onChange={async (e) => {
                        await apiRequest(`/api/admin/orders/${o.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }, adminToken);
                        await refreshAll(adminToken); flash('Order updated');
                      }}
                      className="h-8 rounded-md border border-black/15 bg-white px-2 text-xs"
                    >
                      {['PENDING', 'CONFIRMED', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'COMPLETED', 'CANCELLED'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* BOOKINGS */}
      {tab === 'bookings' && (
        <div className="overflow-x-auto rounded-2xl border border-black/[0.08] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.07] bg-[#F8F9FB] text-[#6B7280]">
              <tr>
                <th className="p-3">Ref</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Vehicle & Service</th>
                <th className="p-3">Schedule</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {bookings.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-[#6B7280]">No service bookings yet.</td></tr>}
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="p-3 font-mono font-semibold">{b.bookingCode}</td>
                  <td className="p-3">{b.customerName}<br /><span className="font-mono text-[#6B7280]">{b.phone}</span></td>
                  <td className="p-3">{b.service?.nameEn}<br /><span className="font-mono text-[#6B7280]">{b.vehicleType} · {b.registrationNo}</span></td>
                  <td className="p-3">{b.preferredDate} · {b.preferredTime}</td>
                  <td className="p-3">
                    <select
                      value={b.status}
                      onChange={async (e) => {
                        await apiRequest(`/api/admin/bookings/${b.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }, adminToken);
                        await refreshAll(adminToken); flash('Booking updated');
                      }}
                      className="h-8 rounded-md border border-black/15 bg-white px-2 text-xs"
                    >
                      {['REQUESTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ENQUIRIES */}
      {tab === 'enquiries' && (
        <div className="space-y-3">
          {enquiries.length === 0 && <div className="rounded-2xl border border-black/[0.07] bg-white p-8 text-center text-xs text-[#6B7280]">No enquiries yet.</div>}
          {enquiries.map((enq) => (
            <div key={enq.id} className="rounded-2xl border border-black/[0.08] bg-white p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#111317]">{enq.subject}</p>
                <p className="text-xs text-[#6B7280]">{enq.customerName} · <span className="font-mono">{enq.phone}</span> {enq.email ? `· ${enq.email}` : ''}</p>
                <p className="text-sm text-[#374151] pt-1">{enq.message}</p>
              </div>
              <select
                value={enq.status}
                onChange={async (e) => {
                  await apiRequest(`/api/admin/enquiries/${enq.id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }, adminToken);
                  await refreshAll(adminToken); flash('Enquiry updated');
                }}
                className="h-9 rounded-lg border border-black/15 bg-white px-3 text-xs shrink-0"
              >
                <option value="NEW">NEW</option>
                <option value="CONTACTED">CONTACTED</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {/* OFFERS */}
      {tab === 'offers' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest(
                '/api/admin/offers',
                {
                  method: 'POST',
                  body: JSON.stringify({
                    titleEn: offerTitleEn,
                    titleTa: offerTitleTa || offerTitleEn,
                    subtitleEn: offerSubEn,
                    subtitleTa: offerSubTa || offerSubEn,
                    discountLabel: offerLabel || null,
                    ctaTarget: 'catalog',
                    active: true,
                  }),
                },
                adminToken
              );
              setOfferTitleEn(''); setOfferTitleTa(''); setOfferSubEn(''); setOfferSubTa(''); setOfferLabel('');
              await refreshAll(adminToken); onDataChanged(); flash('Offer created');
            }}
            className="rounded-2xl border border-black/[0.08] bg-white p-6 space-y-3"
          >
            <h2 className="text-base font-semibold text-[#111317]">Add Offer / Banner</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input required value={offerTitleEn} onChange={(e) => setOfferTitleEn(e.target.value)} placeholder="Title (EN)" className="h-10 rounded-lg border border-black/15 px-3 text-sm" />
              <input value={offerTitleTa} onChange={(e) => setOfferTitleTa(e.target.value)} placeholder="Title (TA)" className="h-10 rounded-lg border border-black/15 px-3 text-sm" />
              <input value={offerLabel} onChange={(e) => setOfferLabel(e.target.value)} placeholder="Short Label (e.g. Set of 4)" className="h-10 rounded-lg border border-black/15 px-3 text-sm" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input required value={offerSubEn} onChange={(e) => setOfferSubEn(e.target.value)} placeholder="Subtitle (EN)" className="h-10 rounded-lg border border-black/15 px-3 text-sm" />
              <input value={offerSubTa} onChange={(e) => setOfferSubTa(e.target.value)} placeholder="Subtitle (TA)" className="h-10 rounded-lg border border-black/15 px-3 text-sm" />
            </div>
            <button type="submit" className="h-10 rounded-lg bg-[#0071E3] px-5 text-xs font-medium text-white cursor-pointer">
              Publish Offer
            </button>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {offers.map((off) => (
              <div key={off.id} className="rounded-2xl border border-black/[0.08] bg-white p-5 flex justify-between gap-4">
                <div>
                  <p className="text-xs text-[#0071E3] font-medium">{off.discountLabel}</p>
                  <p className="text-base font-semibold text-[#111317]">{off.titleEn}</p>
                  <p className="text-xs text-[#4B5563] mt-1">{off.subtitleEn}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/admin/offers/${off.id}`, { method: 'DELETE' }, adminToken);
                    await refreshAll(adminToken); onDataChanged(); flash('Offer removed');
                  }}
                  className="text-red-600 h-fit p-1 cursor-pointer"
                  aria-label="Delete offer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CUSTOMERS */}
      {tab === 'customers' && (
        <div className="overflow-x-auto rounded-2xl border border-black/[0.08] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.07] bg-[#F8F9FB] text-[#6B7280]">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Email</th>
                <th className="p-3">Orders</th>
                <th className="p-3">Addresses</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {customers.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-[#6B7280]">No registered customers yet.</td></tr>}
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="p-3 font-medium text-[#111317]">{c.name}</td>
                  <td className="p-3 font-mono">{c.phone}</td>
                  <td className="p-3">{c.email || '—'}</td>
                  <td className="p-3 font-mono">{c._count?.orders ?? 0}</td>
                  <td className="p-3 font-mono">{c._count?.addresses ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ProductRow({
  product,
  onQuickUpdate,
  onDelete,
}: {
  product: Product;
  onQuickUpdate: (id: string, price: number, stock: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [price, setPrice] = useState(String(product.price));
  const [stock, setStock] = useState(String(product.stockQty));
  return (
    <tr>
      <td className="p-3">
        <div className="flex items-center gap-3">
          <img src={product.imageUrl} alt={product.model} referrerPolicy="no-referrer" className="h-10 w-12 rounded object-cover bg-[#F3F4F7]" />
          <div>
            <p className="font-semibold text-[#111317]">{product.brand.name} {product.model}</p>
            <p className="font-mono text-[11px] text-[#6B7280]">{product.sku}</p>
          </div>
        </div>
      </td>
      <td className="p-3 font-mono">{product.tyreSize}</td>
      <td className="p-3">
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="h-8 w-24 rounded-md border border-black/15 px-2 font-mono text-xs"
        />
      </td>
      <td className="p-3">
        <input
          type="number"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          className="h-8 w-16 rounded-md border border-black/15 px-2 font-mono text-xs"
        />
      </td>
      <td className="p-3 whitespace-nowrap space-x-2">
        <button
          type="button"
          onClick={() => onQuickUpdate(product.id, Number(price), Number(stock))}
          className="rounded-md bg-[#111317] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#0071E3] cursor-pointer"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => onDelete(product.id)}
          className="rounded-md border border-red-200 px-2.5 py-1.5 text-[11px] font-medium text-red-600 hover:bg-red-50 cursor-pointer"
        >
          Delete
        </button>
      </td>
    </tr>
  );
}
