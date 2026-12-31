import { z } from 'zod';

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) =>
      val.startsWith('/') ||
      val.startsWith('https://') ||
      val.startsWith('http://'),
    'Image URL must be a relative path or http/https URL'
  );

export const productCreateSchema = z.object({
  sku: z.string().trim().min(2).max(60),
  model: z.string().trim().min(2).max(120),
  descriptionEn: z.string().trim().min(4).max(1000),
  descriptionTa: z.string().trim().min(2).max(1000),
  vehicleType: z.enum(['CAR', 'BIKE', 'SUV', 'TRUCK', 'BUS', 'COMMERCIAL']),
  tubeType: z.enum(['TUBELESS', 'TUBE']),
  tyreSize: z.string().trim().min(4).max(40),
  width: z.coerce.number().int().min(50).max(500),
  aspectRatio: z.coerce.number().int().min(20).max(120),
  rimDiameter: z.coerce.number().int().min(8).max(30),
  loadIndex: z.string().trim().max(20).optional().nullable(),
  speedRating: z.string().trim().max(10).optional().nullable(),
  warranty: z.string().trim().min(2).max(120),
  price: z.coerce.number().positive().max(500000),
  discountPct: z.coerce.number().min(0).max(80).default(0),
  stockQty: z.coerce.number().int().min(0).max(10000).default(0),
  imageUrl: safeUrlSchema,
  isFeatured: z.boolean().default(false),
  isLatest: z.boolean().default(false),
  isSample: z.boolean().default(false),
  active: z.boolean().default(true),
  specifications: z.record(z.string(), z.string()).optional(),
  brandId: z.string().trim().min(1),
  categoryId: z.string().trim().min(1),
});

export const productUpdateSchema = productCreateSchema.partial();

export const productQuickPatchSchema = z.object({
  price: z.coerce.number().positive().max(500000).optional(),
  discountPct: z.coerce.number().min(0).max(80).optional(),
  stockQty: z.coerce.number().int().min(0).max(10000).optional(),
  active: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

export const categorySchema = z.object({
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  nameEn: z.string().trim().min(2).max(80),
  nameTa: z.string().trim().min(1).max(120),
  description: z.string().trim().max(300).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const brandSchema = z.object({
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(80),
  country: z.string().trim().max(60).optional().nullable(),
  description: z.string().trim().max(300).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const offerSchema = z.object({
  titleEn: z.string().trim().min(3).max(120),
  titleTa: z.string().trim().min(2).max(160),
  subtitleEn: z.string().trim().min(4).max(400),
  subtitleTa: z.string().trim().min(2).max(500),
  discountLabel: z.string().trim().max(40).optional().nullable(),
  ctaLabelEn: z.string().trim().min(2).max(40).default('Explore Offers'),
  ctaLabelTa: z.string().trim().min(1).max(60).default('சலுகைகளை காண்க'),
  ctaTarget: z.enum(['catalog', 'services', 'contact', 'finder']).default('catalog'),
  active: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const orderCreateSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  customerPhone: z.string().trim().min(8).max(20),
  customerEmail: z.string().trim().email().optional().or(z.literal('')),
  fulfillmentType: z.enum(['DELIVERY', 'SHOP_PICKUP']),
  paymentMethod: z.enum(['COD', 'PAY_AT_SHOP']),
  shippingAddress: z.string().trim().max(400).optional().or(z.literal('')),
  notes: z.string().trim().max(400).optional().or(z.literal('')),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(40),
      })
    )
    .min(1)
    .max(30),
});

export const serviceBookingSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(20),
  vehicleType: z.enum(['CAR', 'BIKE', 'SUV', 'TRUCK', 'BUS', 'COMMERCIAL', 'AUTO']),
  registrationNo: z.string().trim().min(4).max(20),
  serviceId: z.string().trim().min(1),
  preferredDate: z.string().trim().min(8).max(20),
  preferredTime: z.string().trim().min(3).max(20),
  notes: z.string().trim().max(400).optional().or(z.literal('')),
});

export const enquirySchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(20),
  email: z.string().trim().email().optional().or(z.literal('')),
  productId: z.string().trim().optional().nullable(),
  subject: z.string().trim().min(2).max(140),
  message: z.string().trim().min(5).max(1000),
});

export const reviewSchema = z.object({
  productId: z.string().trim().optional().nullable(),
  authorName: z.string().trim().min(2).max(80),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(600),
});

export const customerRegisterSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(20),
  email: z.string().trim().email().optional().or(z.literal('')),
  password: z.string().min(6).max(100),
});

export const customerLoginSchema = z.object({
  identifier: z.string().trim().min(3).max(120),
  password: z.string().min(1).max(100),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(20),
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).optional().or(z.literal('')),
  city: z.string().trim().min(2).max(60),
  district: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60).default('Tamil Nadu'),
  pincode: z.string().trim().min(5).max(12),
  isDefault: z.boolean().default(false),
});

export const adminBootstrapSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(100),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email().optional().or(z.literal('')),
  password: z.string().min(1).max(120),
});

export const orderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'COMPLETED', 'CANCELLED']),
});

export const bookingStatusSchema = z.object({
  status: z.enum(['REQUESTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
});

export const enquiryStatusSchema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'RESOLVED']),
  adminNotes: z.string().trim().max(500).optional().nullable(),
});
