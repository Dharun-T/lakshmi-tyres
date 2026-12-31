import crypto from 'crypto';
import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../prisma.ts';
import { optionalCustomerAuth, type AuthenticatedRequest } from '../auth.ts';
import {
  enquirySchema,
  orderCreateSchema,
  reviewSchema,
  serviceBookingSchema,
} from '../validation.ts';

const router = Router();

function makeUniqueCode(prefix: string): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(1000, 9999);
  const randHex = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${year}-${suffix}${randHex}`;
}

function serializeProduct(p: any) {
  let specs: Record<string, string> = {};
  try {
    specs = typeof p.specifications === 'string' ? JSON.parse(p.specifications) : p.specifications ?? {};
  } catch {
    specs = {};
  }
  const discountedPrice = Math.round(p.price * (1 - (p.discountPct ?? 0) / 100));
  return {
    ...p,
    specifications: specs,
    finalPrice: discountedPrice,
  };
}

router.get('/health', async (_req, res) => {
  try {
    const productCount = await prisma.product.count();
    res.json({ ok: true, products: productCount });
  } catch (err) {
    console.error('Health check failed:', err);
    res.status(500).json({ ok: false, error: 'Database unavailable' });
  }
});

router.get('/categories', async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
      include: {
        _count: { select: { products: { where: { active: true } } } },
      },
    });
    res.json(categories);
  } catch (err) {
    console.error('GET /categories failed:', err);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

router.get('/brands', async (_req, res) => {
  try {
    const brands = await prisma.brand.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { products: { where: { active: true } } } },
      },
    });
    res.json(brands);
  } catch (err) {
    console.error('GET /brands failed:', err);
    res.status(500).json({ error: 'Failed to load brands' });
  }
});

router.get('/offers', async (_req, res) => {
  try {
    const offers = await prisma.offerBanner.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    res.json(offers);
  } catch (err) {
    console.error('GET /offers failed:', err);
    res.status(500).json({ error: 'Failed to load offers' });
  }
});

router.get('/filters/meta', async (_req, res) => {
  try {
    const rows = await prisma.product.findMany({
      where: { active: true },
      select: { width: true, aspectRatio: true, rimDiameter: true, vehicleType: true, tubeType: true, price: true },
    });
    const widths = Array.from(new Set(rows.map((r) => r.width))).sort((a, b) => a - b);
    const aspectRatios = Array.from(new Set(rows.map((r) => r.aspectRatio))).sort((a, b) => a - b);
    const rimDiameters = Array.from(new Set(rows.map((r) => r.rimDiameter))).sort((a, b) => a - b);
    const minPrice = rows.length ? Math.min(...rows.map((r) => r.price)) : 0;
    const maxPrice = rows.length ? Math.max(...rows.map((r) => r.price)) : 50000;
    res.json({ widths, aspectRatios, rimDiameters, minPrice, maxPrice });
  } catch (err) {
    console.error('GET /filters/meta failed:', err);
    res.status(500).json({ error: 'Failed to load filter options' });
  }
});

router.get('/products', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const brand = typeof req.query.brand === 'string' ? req.query.brand.trim() : '';
    const vehicleType = typeof req.query.vehicleType === 'string' ? req.query.vehicleType.trim().toUpperCase() : '';
    const tubeType = typeof req.query.tubeType === 'string' ? req.query.tubeType.trim().toUpperCase() : '';
    const width = req.query.width ? Number(req.query.width) : undefined;
    const aspectRatio = req.query.aspectRatio ? Number(req.query.aspectRatio) : undefined;
    const rimDiameter = req.query.rimDiameter ? Number(req.query.rimDiameter) : undefined;
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    const featured = req.query.featured === 'true';
    const latest = req.query.latest === 'true';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';

    const where: Prisma.ProductWhereInput = { active: true };

    if (category === 'tubeless-tyres') {
      where.tubeType = 'TUBELESS';
    } else if (category === 'tube-tyres') {
      where.tubeType = 'TUBE';
    } else if (category) {
      where.category = { slug: category };
    }

    if (brand) where.brand = { slug: brand };
    if (vehicleType && ['CAR', 'BIKE', 'SUV', 'TRUCK', 'BUS', 'COMMERCIAL'].includes(vehicleType)) {
      where.vehicleType = vehicleType;
    }
    if (tubeType && ['TUBELESS', 'TUBE'].includes(tubeType)) {
      where.tubeType = tubeType;
    }
    if (width && Number.isFinite(width)) where.width = width;
    if (aspectRatio && Number.isFinite(aspectRatio)) where.aspectRatio = aspectRatio;
    if (rimDiameter && Number.isFinite(rimDiameter)) where.rimDiameter = rimDiameter;
    if ((minPrice !== undefined && Number.isFinite(minPrice)) || (maxPrice !== undefined && Number.isFinite(maxPrice))) {
      where.price = {};
      if (minPrice !== undefined && Number.isFinite(minPrice)) where.price.gte = minPrice;
      if (maxPrice !== undefined && Number.isFinite(maxPrice)) where.price.lte = maxPrice;
    }
    if (featured) where.isFeatured = true;
    if (latest) where.isLatest = true;

    if (q) {
      where.OR = [
        { model: { contains: q } },
        { tyreSize: { contains: q } },
        { sku: { contains: q } },
        { brand: { name: { contains: q } } },
        { category: { nameEn: { contains: q } } },
      ];
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ isFeatured: 'desc' }, { createdAt: 'desc' }];
    if (sort === 'price_asc') orderBy = [{ price: 'asc' }];
    else if (sort === 'price_desc') orderBy = [{ price: 'desc' }];
    else if (sort === 'latest') orderBy = [{ isLatest: 'desc' }, { createdAt: 'desc' }];
    else if (sort === 'discount') orderBy = [{ discountPct: 'desc' }];

    const products = await prisma.product.findMany({
      where,
      include: {
        brand: true,
        category: true,
        reviews: { where: { approved: true }, select: { rating: true } },
      },
      orderBy,
    });

    res.json(
      products.map((p) => {
        const ratings = p.reviews.map((r) => r.rating);
        const avgRating = ratings.length
          ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
          : null;
        return {
          ...serializeProduct(p),
          avgRating,
          reviewCount: ratings.length,
        };
      })
    );
  } catch (err) {
    console.error('GET /products failed:', err);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

router.get('/products/:id', async (req, res) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, active: true },
      include: {
        brand: true,
        category: true,
        reviews: { where: { approved: true }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const related = await prisma.product.findMany({
      where: {
        active: true,
        id: { not: product.id },
        OR: [{ categoryId: product.categoryId }, { vehicleType: product.vehicleType }],
      },
      include: { brand: true, category: true },
      take: 4,
      orderBy: { isFeatured: 'desc' },
    });

    res.json({
      ...serializeProduct(product),
      related: related.map(serializeProduct),
    });
  } catch (err) {
    console.error('GET /products/:id failed:', err);
    res.status(500).json({ error: 'Failed to load product details' });
  }
});

router.get('/reviews', async (_req, res) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { approved: true },
      orderBy: { createdAt: 'desc' },
      take: 12,
      include: {
        product: { select: { id: true, model: true, tyreSize: true, brand: { select: { name: true } } } },
      },
    });
    res.json(reviews);
  } catch (err) {
    console.error('GET /reviews failed:', err);
    res.status(500).json({ error: 'Failed to load reviews' });
  }
});

router.post('/reviews', async (req, res) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid review data', details: parsed.error.flatten() });
    return;
  }
  try {
    if (parsed.data.productId) {
      const exists = await prisma.product.findUnique({ where: { id: parsed.data.productId }, select: { id: true } });
      if (!exists) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
    }
    const created = await prisma.review.create({
      data: {
        productId: parsed.data.productId || null,
        authorName: parsed.data.authorName,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        isSample: false,
        approved: true,
      },
    });
    res.status(201).json(created);
  } catch (err) {
    console.error('POST /reviews failed:', err);
    res.status(500).json({ error: 'Failed to save review' });
  }
});

router.get('/services', async (_req, res) => {
  try {
    const services = await prisma.service.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    });
    res.json(
      services.map((s) => {
        let highlightsEn: string[] = [];
        let highlightsTa: string[] = [];
        try {
          highlightsEn = JSON.parse(s.highlightsEn);
        } catch {
          highlightsEn = [];
        }
        try {
          highlightsTa = JSON.parse(s.highlightsTa);
        } catch {
          highlightsTa = [];
        }
        return { ...s, highlightsEn, highlightsTa };
      })
    );
  } catch (err) {
    console.error('GET /services failed:', err);
    res.status(500).json({ error: 'Failed to load services' });
  }
});

router.post('/service-bookings', async (req, res) => {
  const parsed = serviceBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid booking details', details: parsed.error.flatten() });
    return;
  }
  try {
    const svc = await prisma.service.findUnique({ where: { id: parsed.data.serviceId } });
    if (!svc || !svc.active) {
      res.status(404).json({ error: 'Selected service not found' });
      return;
    }
    const booking = await prisma.serviceBooking.create({
      data: {
        bookingCode: makeUniqueCode('LTS'),
        customerName: parsed.data.customerName,
        phone: parsed.data.phone,
        vehicleType: parsed.data.vehicleType,
        registrationNo: parsed.data.registrationNo.toUpperCase(),
        serviceId: svc.id,
        preferredDate: parsed.data.preferredDate,
        preferredTime: parsed.data.preferredTime,
        notes: parsed.data.notes || null,
        status: 'REQUESTED',
      },
      include: { service: { select: { nameEn: true, nameTa: true, startingPrice: true } } },
    });
    res.status(201).json(booking);
  } catch (err) {
    console.error('POST /service-bookings failed:', err);
    res.status(500).json({ error: 'Failed to submit service booking' });
  }
});

router.post('/enquiries', async (req, res) => {
  const parsed = enquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid enquiry details', details: parsed.error.flatten() });
    return;
  }
  try {
    if (parsed.data.productId) {
      const exists = await prisma.product.findUnique({ where: { id: parsed.data.productId }, select: { id: true } });
      if (!exists) {
        res.status(404).json({ error: 'Referenced product not found' });
        return;
      }
    }
    const enquiry = await prisma.enquiry.create({
      data: {
        customerName: parsed.data.customerName,
        phone: parsed.data.phone,
        email: parsed.data.email || null,
        productId: parsed.data.productId || null,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: 'NEW',
      },
    });
    res.status(201).json(enquiry);
  } catch (err) {
    console.error('POST /enquiries failed:', err);
    res.status(500).json({ error: 'Failed to submit enquiry' });
  }
});

router.post('/orders', optionalCustomerAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = orderCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order details', details: parsed.error.flatten() });
    return;
  }
  if (parsed.data.fulfillmentType === 'DELIVERY' && (!parsed.data.shippingAddress || parsed.data.shippingAddress.length < 10)) {
    res.status(400).json({ error: 'Delivery address is required for Cash on Delivery / local delivery.' });
    return;
  }

  try {
    const order = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      let discountTotal = 0;
      const itemsToCreate: Array<{
        productId: string;
        titleSnapshot: string;
        brandSnapshot: string;
        sizeSnapshot: string;
        unitPrice: number;
        discountPct: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      // Consolidate duplicate product IDs in the request
      const qtyMap = new Map<string, number>();
      for (const item of parsed.data.items) {
        qtyMap.set(item.productId, (qtyMap.get(item.productId) ?? 0) + item.quantity);
      }

      for (const [productId, quantity] of qtyMap.entries()) {
        const product = await tx.product.findFirst({
          where: { id: productId, active: true },
          include: { brand: true },
        });
        if (!product) {
          throw new Error(`Product not found or unavailable`);
        }
        if (product.stockQty < quantity) {
          throw new Error(`Insufficient stock for ${product.brand.name} ${product.model} (${product.stockQty} left)`);
        }

        const rawLine = product.price * quantity;
        const lineDiscount = Math.round(rawLine * (product.discountPct / 100));
        const finalLine = Math.round(rawLine - lineDiscount);

        subtotal += Math.round(rawLine);
        discountTotal += lineDiscount;

        await tx.product.update({
          where: { id: product.id },
          data: { stockQty: { decrement: quantity } },
        });

        itemsToCreate.push({
          productId: product.id,
          titleSnapshot: product.model,
          brandSnapshot: product.brand.name,
          sizeSnapshot: product.tyreSize,
          unitPrice: product.price,
          discountPct: product.discountPct,
          quantity,
          lineTotal: finalLine,
        });
      }

      const grandTotal = subtotal - discountTotal;

      return tx.order.create({
        data: {
          orderNumber: makeUniqueCode('LT'),
          userId: req.auth?.role === 'CUSTOMER' ? req.auth.sub : null,
          customerName: parsed.data.customerName,
          customerPhone: parsed.data.customerPhone,
          customerEmail: parsed.data.customerEmail || null,
          fulfillmentType: parsed.data.fulfillmentType,
          paymentMethod: parsed.data.paymentMethod,
          shippingAddress:
            parsed.data.fulfillmentType === 'SHOP_PICKUP'
              ? 'Pickup at LAKSHMI TYRES, Velur, Namakkal, Tamil Nadu'
              : parsed.data.shippingAddress || null,
          notes: parsed.data.notes || null,
          subtotal,
          discountTotal,
          grandTotal,
          status: 'PENDING',
          items: { create: itemsToCreate },
        },
        include: { items: true },
      });
    });

    res.status(201).json(order);
  } catch (err: any) {
    const message = err instanceof Error ? err.message : 'Order creation failed';
    const isClientErr = message.includes('Product not found') || message.includes('Insufficient stock');
    if (!isClientErr) console.error('POST /orders failed:', err);
    res.status(isClientErr ? 400 : 500).json({ error: message });
  }
});

router.get('/orders/lookup', async (req, res) => {
  const orderNumber = typeof req.query.orderNumber === 'string' ? req.query.orderNumber.trim().toUpperCase() : '';
  const phone = typeof req.query.phone === 'string' ? req.query.phone.replace(/\s+/g, '') : '';
  if (!orderNumber || phone.length < 8) {
    res.status(400).json({ error: 'Provide both order number and phone number' });
    return;
  }
  try {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    });
    if (!order || order.customerPhone.replace(/\s+/g, '').slice(-10) !== phone.slice(-10)) {
      res.status(404).json({ error: 'No matching order found' });
      return;
    }
    res.json(order);
  } catch (err) {
    console.error('GET /orders/lookup failed:', err);
    res.status(500).json({ error: 'Failed to look up order' });
  }
});

export default router;
