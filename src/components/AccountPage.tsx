import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, MapPin, Package, ShieldAlert, Trash2 } from 'lucide-react';
import type { ConfirmationResult } from 'firebase/auth';
import { apiRequest } from '../lib/api.ts';
import { isFirebaseConfigured, sendFirebasePhoneOtp } from '../lib/firebase.ts';
import { formatINR, useTranslations } from '../lib/i18n.ts';
import type { CustomerUser, Language, OrderRecord } from '../types.ts';

interface AccountPageProps {
  lang: Language;
  customer: CustomerUser | null;
  customerToken: string | null;
  onAuthChange: (token: string | null, user: CustomerUser | null) => void;
}

export function AccountPage({ lang, customer, customerToken, onAuthChange }: AccountPageProps) {
  const t = useTranslations(lang);
  const [tab, setTab] = useState<'account' | 'firebase' | 'track'>('account');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Login / register state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Profile orders & addresses
  const [profile, setProfile] = useState<CustomerUser | null>(customer);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('Velur');
  const [addrDistrict, setAddrDistrict] = useState('Namakkal');
  const [addrPincode, setAddrPincode] = useState('638182');
  const [addrMsg, setAddrMsg] = useState('');

  // Order lookup state
  const [lookupOrderNo, setLookupOrderNo] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupResult, setLookupResult] = useState<OrderRecord | null>(null);
  const [lookupError, setLookupError] = useState('');

  // Genuine Firebase Phone OTP state
  const [fbPhone, setFbPhone] = useState('+91');
  const [fbOtp, setFbOtp] = useState('');
  const [fbConfirmation, setFbConfirmation] = useState<ConfirmationResult | null>(null);
  const [fbStatus, setFbStatus] = useState('');
  const [fbError, setFbError] = useState('');

  useEffect(() => {
    if (!customerToken) {
      setProfile(null);
      setOrders([]);
      return;
    }
    Promise.all([
      apiRequest<CustomerUser>('/api/customer/me', {}, customerToken),
      apiRequest<OrderRecord[]>('/api/customer/orders', {}, customerToken),
    ])
      .then(([me, ords]) => {
        setProfile(me);
        setOrders(ords);
      })
      .catch(() => {
        onAuthChange(null, null);
      });
  }, [customerToken]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: CustomerUser }>('/api/customer/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      onAuthChange(res.token, res.user);
      setPassword('');
    } catch (err: any) {
      setAuthError(err.message || 'Sign in failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: CustomerUser }>('/api/customer/register', {
        method: 'POST',
        body: JSON.stringify({ name, phone, email, password }),
      });
      onAuthChange(res.token, res.user);
      setPassword('');
    } catch (err: any) {
      setAuthError(err.message || 'Registration failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!customerToken || !profile) return;
    setAddrMsg('');
    try {
      await apiRequest(
        '/api/customer/addresses',
        {
          method: 'POST',
          body: JSON.stringify({
            label: addrLabel,
            fullName: profile.name,
            phone: profile.phone,
            line1: addrLine1,
            city: addrCity,
            district: addrDistrict,
            state: 'Tamil Nadu',
            pincode: addrPincode,
            isDefault: true,
          }),
        },
        customerToken
      );
      const refreshed = await apiRequest<CustomerUser>('/api/customer/me', {}, customerToken);
      setProfile(refreshed);
      setAddrLine1('');
      setAddrMsg('Address saved.');
    } catch (err: any) {
      setAddrMsg(err.message || 'Failed to save address');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!customerToken) return;
    await apiRequest(`/api/customer/addresses/${id}`, { method: 'DELETE' }, customerToken);
    const refreshed = await apiRequest<CustomerUser>('/api/customer/me', {}, customerToken);
    setProfile(refreshed);
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    try {
      const order = await apiRequest<OrderRecord>(
        `/api/orders/lookup?orderNumber=${encodeURIComponent(lookupOrderNo)}&phone=${encodeURIComponent(lookupPhone)}`
      );
      setLookupResult(order);
    } catch (err: any) {
      setLookupError(err.message || 'Order not found');
    }
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setFbError('');
    setFbStatus('');
    try {
      const confirmation = await sendFirebasePhoneOtp(fbPhone, 'firebase-recaptcha-container');
      setFbConfirmation(confirmation);
      setFbStatus('OTP sent via Firebase Authentication. Enter the 6-digit code below.');
    } catch (err: any) {
      setFbError(err.message || 'Unable to send Firebase SMS OTP');
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!fbConfirmation) return;
    setFbError('');
    try {
      const cred = await fbConfirmation.confirm(fbOtp);
      setFbStatus(`Verified with Firebase UID: ${cred.user.uid}`);
      setFbOtp('');
    } catch (err: any) {
      setFbError(err.message || 'Invalid verification code');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight text-[#111317]">{t.account.title}</h1>
        <p className="text-sm text-[#6B7280]">{t.account.subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#ECEEF2] p-1.5 w-fit">
        {(['account', 'firebase', 'track'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              tab === k ? 'bg-white text-[#111317] shadow-sm' : 'text-[#4B5563] hover:text-[#111317]'
            }`}
          >
            {k === 'account' ? t.account.tabAccount : k === 'firebase' ? t.account.tabFirebase : t.account.tabTrack}
          </button>
        ))}
      </div>

      {tab === 'account' && !customerToken && (
        <div className="max-w-md rounded-2xl border border-black/[0.08] bg-white p-7 space-y-5">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F1F3F7]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
              className={`h-9 rounded-md text-xs font-medium cursor-pointer ${
                authMode === 'login' ? 'bg-white text-[#111317] shadow-sm' : 'text-[#6B7280]'
              }`}
            >
              {t.account.login}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
              }}
              className={`h-9 rounded-md text-xs font-medium cursor-pointer ${
                authMode === 'register' ? 'bg-white text-[#111317] shadow-sm' : 'text-[#6B7280]'
              }`}
            >
              {t.account.register}
            </button>
          </div>

          {authError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200">{authError}</p>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                Phone or Email
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                  placeholder="+91 9XXXXXXXXX or email"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                Password
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                />
              </label>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-lg bg-[#111317] text-sm font-medium text-white hover:bg-[#0071E3] cursor-pointer"
              >
                {authBusy ? 'Signing in...' : t.account.login}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                {t.cart.fullName}
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                {t.cart.phone}
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                  placeholder="+91 9XXXXXXXXX"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                {t.cart.emailOptional}
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-[#374151]">
                Password (min 6 chars)
                <input
                  required
                  minLength={6}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
                />
              </label>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-lg bg-[#0071E3] text-sm font-medium text-white hover:bg-[#005BB5] cursor-pointer"
              >
                {authBusy ? 'Creating...' : t.account.register}
              </button>
            </form>
          )}
        </div>
      )}

      {tab === 'account' && customerToken && profile && (
        <div className="space-y-8">
          <div className="rounded-2xl border border-black/[0.08] bg-white p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-[#111317]">{profile.name}</h2>
              <p className="text-xs text-[#6B7280] font-mono mt-0.5">
                {profile.phone} {profile.email ? `· ${profile.email}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAuthChange(null, null)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-black/15 px-4 text-xs font-medium text-[#374151] hover:bg-[#F3F4F7] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              {t.account.logout}
            </button>
          </div>

          {/* Order History */}
          <div className="rounded-2xl border border-black/[0.08] bg-white p-6 space-y-4">
            <h3 className="text-lg font-semibold text-[#111317] inline-flex items-center gap-2">
              <Package className="h-5 w-5 text-[#0071E3]" />
              {t.account.ordersTitle}
            </h3>
            {orders.length === 0 ? (
              <p className="text-sm text-[#6B7280]">{t.account.noOrders}</p>
            ) : (
              <div className="divide-y divide-black/[0.06]">
                {orders.map((ord) => (
                  <div key={ord.id} className="py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#111317]">{ord.orderNumber}</p>
                      <p className="text-xs text-[#6B7280]">
                        {ord.items.length} item(s) · {ord.fulfillmentType} · {ord.paymentMethod} · {ord.status}
                      </p>
                    </div>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#111317]">
                      {formatINR(ord.grandTotal)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved Addresses */}
          <div className="rounded-2xl border border-black/[0.08] bg-white p-6 space-y-4">
            <h3 className="text-lg font-semibold text-[#111317] inline-flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[#0071E3]" />
              {t.account.addressesTitle}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(profile.addresses ?? []).map((addr) => (
                <div key={addr.id} className="rounded-xl border border-black/[0.07] p-4 text-xs space-y-1 flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#111317]">{addr.label}</p>
                    <p className="text-[#4B5563]">{addr.line1}</p>
                    <p className="text-[#6B7280]">
                      {addr.city}, {addr.district}, {addr.state} - {addr.pincode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="p-1.5 text-[#9CA3AF] hover:text-red-600 cursor-pointer h-fit"
                    aria-label="Delete address"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddAddress} className="grid grid-cols-1 gap-3 sm:grid-cols-4 pt-3 border-t border-black/[0.06]">
              <input
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label"
                className="h-10 rounded-lg border border-black/15 px-3 text-sm"
              />
              <input
                required
                value={addrLine1}
                onChange={(e) => setAddrLine1(e.target.value)}
                placeholder="Street / Door No."
                className="h-10 sm:col-span-2 rounded-lg border border-black/15 px-3 text-sm"
              />
              <input
                required
                value={addrPincode}
                onChange={(e) => setAddrPincode(e.target.value)}
                placeholder="Pincode"
                className="h-10 rounded-lg border border-black/15 px-3 text-sm font-mono"
              />
              <input
                required
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="City"
                className="h-10 rounded-lg border border-black/15 px-3 text-sm"
              />
              <input
                required
                value={addrDistrict}
                onChange={(e) => setAddrDistrict(e.target.value)}
                placeholder="District"
                className="h-10 rounded-lg border border-black/15 px-3 text-sm"
              />
              <button
                type="submit"
                className="h-10 sm:col-span-2 rounded-lg bg-[#111317] text-xs font-medium text-white hover:bg-[#0071E3] cursor-pointer"
              >
                {t.account.addAddress}
              </button>
            </form>
            {addrMsg && <p className="text-xs text-[#0071E3]">{addrMsg}</p>}
          </div>
        </div>
      )}

      {tab === 'firebase' && (
        <div className="max-w-lg rounded-2xl border border-black/[0.08] bg-white p-7 space-y-5">
          {!isFirebaseConfigured ? (
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 shrink-0 text-[#B45309] mt-0.5" />
                <div className="space-y-2">
                  <h2 className="text-base font-semibold text-[#111317]">
                    {t.account.firebaseNotConfiguredTitle}
                  </h2>
                  <p className="text-xs leading-relaxed text-[#4B5563]">
                    {t.account.firebaseNotConfiguredBody}
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-[#F8F9FB] border border-black/[0.06] p-4 text-[11px] font-mono text-[#374151] space-y-1">
                <p>VITE_FIREBASE_API_KEY=...</p>
                <p>VITE_FIREBASE_AUTH_DOMAIN=...</p>
                <p>VITE_FIREBASE_PROJECT_ID=...</p>
                <p>VITE_FIREBASE_APP_ID=...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-[#111317]">Genuine Firebase Phone OTP</h2>
              {fbError && <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{fbError}</p>}
              {fbStatus && <p className="rounded-lg bg-blue-50 p-3 text-xs text-[#0071E3]">{fbStatus}</p>}
              {!fbConfirmation ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <input
                    required
                    value={fbPhone}
                    onChange={(e) => setFbPhone(e.target.value)}
                    placeholder="+919500515822"
                    className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm font-mono"
                  />
                  <div id="firebase-recaptcha-container" />
                  <button
                    type="submit"
                    className="w-full h-11 rounded-lg bg-[#0071E3] text-sm font-medium text-white cursor-pointer"
                  >
                    Send Real SMS OTP
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <input
                    required
                    value={fbOtp}
                    onChange={(e) => setFbOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm font-mono"
                  />
                  <button
                    type="submit"
                    className="w-full h-11 rounded-lg bg-[#111317] text-sm font-medium text-white cursor-pointer"
                  >
                    Verify OTP
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'track' && (
        <div className="max-w-lg rounded-2xl border border-black/[0.08] bg-white p-7 space-y-5">
          <h2 className="text-lg font-semibold text-[#111317]">{t.account.tabTrack}</h2>
          <form onSubmit={handleLookup} className="space-y-3">
            <input
              required
              value={lookupOrderNo}
              onChange={(e) => setLookupOrderNo(e.target.value)}
              placeholder="Order ID (e.g. LT-2026-...)"
              className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm font-mono"
            />
            <input
              required
              value={lookupPhone}
              onChange={(e) => setLookupPhone(e.target.value)}
              placeholder="Phone number used for order"
              className="h-11 w-full rounded-lg border border-black/15 px-3 text-sm"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#111317] text-sm font-medium text-white hover:bg-[#0071E3] cursor-pointer"
            >
              Find Order
            </button>
          </form>
          {lookupError && <p className="text-xs text-red-600">{lookupError}</p>}
          {lookupResult && (
            <div className="rounded-xl bg-[#F8F9FB] border border-black/[0.06] p-4 space-y-2 text-xs">
              <div className="flex justify-between font-semibold text-sm text-[#111317]">
                <span className="font-mono">{lookupResult.orderNumber}</span>
                <span>{lookupResult.status}</span>
              </div>
              <p className="text-[#4B5563]">
                {lookupResult.customerName} · {lookupResult.fulfillmentType} · {lookupResult.paymentMethod}
              </p>
              <div className="pt-2 border-t border-black/[0.06] space-y-1">
                {lookupResult.items.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span>
                      {item.quantity} × {item.brandSnapshot} {item.titleSnapshot}
                    </span>
                    <span className="font-mono">{formatINR(item.lineTotal)}</span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-black/[0.06] flex justify-between font-semibold text-[#111317]">
                <span>Total</span>
                <span className="font-mono">{formatINR(lookupResult.grandTotal)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
