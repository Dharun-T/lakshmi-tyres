export type Language = 'en' | 'ta';

export type PageRoute =
  | 'home'
  | 'catalog'
  | 'finder'
  | 'product'
  | 'services'
  | 'offers'
  | 'contact'
  | 'account'
  | 'admin';

export interface Category {
  id: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  description?: string | null;
  sortOrder: number;
  _count?: { products: number };
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  country?: string | null;
  description?: string | null;
  sortOrder: number;
  _count?: { products: number };
}

export interface Review {
  id: string;
  productId?: string | null;
  authorName: string;
  rating: number;
  comment: string;
  isSample: boolean;
  approved: boolean;
  createdAt: string;
  product?: { id: string; model: string; tyreSize: string; brand?: { name: string } } | null;
}

export interface Product {
  id: string;
  sku: string;
  model: string;
  descriptionEn: string;
  descriptionTa: string;
  vehicleType: 'CAR' | 'BIKE' | 'SUV' | 'TRUCK' | 'BUS' | 'COMMERCIAL';
  tubeType: 'TUBELESS' | 'TUBE';
  tyreSize: string;
  width: number;
  aspectRatio: number;
  rimDiameter: number;
  loadIndex?: string | null;
  speedRating?: string | null;
  warranty: string;
  price: number;
  finalPrice: number;
  discountPct: number;
  stockQty: number;
  imageUrl: string;
  isFeatured: boolean;
  isLatest: boolean;
  isSample: boolean;
  active: boolean;
  specifications: Record<string, string>;
  brandId: string;
  brand: Brand;
  categoryId: string;
  category: Category;
  avgRating?: number | null;
  reviewCount?: number;
  reviews?: Review[];
  related?: Product[];
}

export interface OfferBanner {
  id: string;
  titleEn: string;
  titleTa: string;
  subtitleEn: string;
  subtitleTa: string;
  discountLabel?: string | null;
  ctaLabelEn: string;
  ctaLabelTa: string;
  ctaTarget: string;
  active: boolean;
  sortOrder: number;
}

export interface ServiceItem {
  id: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  descriptionEn: string;
  descriptionTa: string;
  durationMins: number;
  startingPrice: number;
  highlightsEn: string[];
  highlightsTa: string[];
  active: boolean;
  sortOrder: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  id: string;
  productId?: string | null;
  titleSnapshot: string;
  brandSnapshot: string;
  sizeSnapshot: string;
  unitPrice: number;
  discountPct: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  fulfillmentType: 'DELIVERY' | 'SHOP_PICKUP';
  paymentMethod: 'COD' | 'PAY_AT_SHOP';
  shippingAddress?: string | null;
  notes?: string | null;
  subtotal: number;
  discountTotal: number;
  grandTotal: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
}

export interface ServiceBookingRecord {
  id: string;
  bookingCode: string;
  customerName: string;
  phone: string;
  vehicleType: string;
  registrationNo: string;
  serviceId: string;
  service?: { nameEn: string; nameTa: string; startingPrice?: number };
  preferredDate: string;
  preferredTime: string;
  notes?: string | null;
  status: string;
  createdAt: string;
}

export interface EnquiryRecord {
  id: string;
  customerName: string;
  phone: string;
  email?: string | null;
  productId?: string | null;
  product?: { id: string; model: string; tyreSize: string; brand?: { name: string } } | null;
  subject: string;
  message: string;
  status: string;
  adminNotes?: string | null;
  createdAt: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  district: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface CustomerUser {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  firebaseUid?: string | null;
  createdAt: string;
  addresses?: CustomerAddress[];
  _count?: { orders: number; addresses: number };
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface FilterMeta {
  widths: number[];
  aspectRatios: number[];
  rimDiameters: number[];
  minPrice: number;
  maxPrice: number;
}
