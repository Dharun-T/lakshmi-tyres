import { Router } from 'express';
import { prisma } from '../prisma.ts';
import {
  getAdminSetupState,
  hashPassword,
  requireAdminAuth,
  signToken,
  verifyEnvAdminPasscode,
  verifyPassword,
  type AuthenticatedRequest,
} from '../auth.ts';
import { imageUpload } from '../uploads.ts';
import {
  adminBootstrapSchema,
  adminLoginSchema,
  bookingStatusSchema,
  brandSchema,
  categorySchema,
  enquiryStatusSchema,
  offerSchema,
  orderStatusSchema,
  productCreateSchema,
  productQuickPatchSchema,
  productUpdateSchema,
} from '../validation.ts';

const router = Router();

router.get('/bootstrap-status', async (_req, res) => {
  try {
    const state = await getAdminSetupState();
    res.json(state);
  } catch (err) {
    console.error('GET /admin/bootstrap-status failed:', err);
    res.status(500).json({ error: 'Failed to check admin setup state' });
  }
});

router.post('/bootstrap', async (req, res) => {
  const parsed = adminBootstrapSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid name, email, and password (min 8 chars)' });
    return;
  }
  try {
    const created = await prisma.$transaction(async (tx) => {
      const envPasscode = process.env.ADMIN_PASSCODE?.trim() ?? '';
      if (envPasscode.length > 0) {
        throw new Error('LOCKED_BY_ENV');
      }
      const existingCount = await tx.admin.count();
      if (existingCount > 0) {
        throw new Error('ALREADY_CLAIMED');
      }
      return tx.admin.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          passwordHash: hashPassword(parsed.data.password),
          role: 'SUPER_ADMIN',
          active: true,
        },
        select: { id: true, name: true, email: true, role: true },
      });
    });

    const token = signToken({
      sub: created.id,
      role: 'ADMIN',
      name: created.name,
      email: created.email,
    });

    res.status(201).json({ token, admin: created });
  } catch (err: any) {
    if (err?.message === 'LOCKED_BY_ENV') {
      res.status(403).json({ error: 'Admin access is configured via server ADMIN_PASSCODE.' });
      return;
    }
    if (err?.message === 'ALREADY_CLAIMED') {
      res.status(403).json({ error: 'Admin account has already been initialized. Please sign in.' });
      return;
    }
    console.error('POST /admin/bootstrap failed:', err);
    res.status(500).json({ error: 'Admin initialization failed' });
  }
});

router.post('/login', async (req, res) => {
  const parsed = adminLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid login input' });
    return;
  }
  try {
    const { email, password } = parsed.data;

    // 1. Server ADMIN_PASSCODE always takes precedence if configured
    if (verifyEnvAdminPasscode(password)) {
      const token = signToken({
        sub: 'env-admin',
        role: 'ADMIN',
        name: 'Store Administrator',
        email: email || 'admin@lakshmityres.local',
      });
      res.json({
        token,
        admin: { id: 'env-admin', name: 'Store Administrator', email: email || 'admin', role: 'SUPER_ADMIN' },
      });
      return;
    }

    // 2. Otherwise verify DB Admin email + scrypt password
    if (!email) {
      res.status(401).json({ error: 'Admin email and password required' });
      return;
    }
    const admin = await prisma.admin.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (!admin || !admin.active || !verifyPassword(password, admin.passwordHash)) {
      res.status(401).json({ error: 'Invalid admin credentials' });
      return;
    }

    const token = signToken({
      sub: admin.id,
      role: 'ADMIN',
      name: admin.name,
      email: admin.email,
    });
    res.json({
      token,
      admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
    });
  } catch (err) {
    console.error('POST /admin/login failed:', err);
    res.status(500).json({ error: 'Admin login failed' });
  }
});

// Protect all routes below with Admin RBAC
router.use(requireAdminAuth);

router.get('/me', (req: AuthenticatedRequest, res) => {
  res.json({ id: req.auth!.sub, name: req.auth!.name, email: req.auth!.email, role: req.auth!.role });
});

router.get('/stats', async (_req, res) => {
  try {
    const [
      totalProducts,
      lowStockProducts,
      totalOrders,
      pendingOrders,
      totalBookings,
      newEnquiries,
      totalCustomers,
      orders,
      brands,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { stockQty: { lte: 6 } } }),
      prisma.order.count(),
      prisma.order.count({ where: { status: 'PENDING' } }),
      prisma.serviceBooking.count(),
      prisma.enquiry.count({ where: { status: 'NEW' } }),
      prisma.user.count(),
      prisma.order.findMany({ select: { grandTotal: true, status: true, createdAt: true } }),
      prisma.brand.findMany({ include: { _count: { select: { products: true } } }, orderBy: { sortOrder: 'asc' } }),
    ]);

    const revenueTotal = orders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + o.grandTotal, 0);

    const statusCounts = new Map<string, number>();
    for (const o of orders) {
      statusCounts.set(o.status, (statusCounts.get(o.status) ?? 0) + 1);
    }

    res.json({
      totalProducts,
      lowStockProducts,
      totalOrders,
      pendingOrders,
      totalBookings,
      newEnquiries,
      totalCustomers,
      revenueTotal,
      brandBreakdown: brands.map((b) => ({ name: b.name, products: b._count.products })),
      orderStatusBreakdown: Array.from(statusCounts.entries()).map(([status, count]) => ({ status, count })),
    });
  } catch (err) {
    console.error('GET /admin/stats failed:', err);
    res.status(500).json({ error: 'Failed to load dashboard statistics' });
  }
});

router.post('/uploads', imageUpload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No image file provided' });
    return;
  }
  res.status(201).json({
    filename: req.file.filename,
    url: `/uploads/${req.file.filename}`,
  });
});

// PRODUCTS CRUD
router.get('/products', async (_req, res) => {
  try {
    const products = await prisma.product.findMany({
      include: { brand: true, category: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(
      products.map((p) => {
        let specs: Record<string, string> = {};
        try {
          specs = JSON.parse(p.specifications);
        } catch {
          specs = {};
        }
        return { ...p, specifications: specs };
      })
    );
  } catch (err) {
    console.error('GET /admin/products failed:', err);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

router.post('/products', async (req, res) => {
  const parsed = productCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product fields', details: parsed.error.flatten() });
    return;
  }
  try {
    const created = await prisma.product.create({
      data: {
        ...parsed.data,
        loadIndex: parsed.data.loadIndex || null,
        speedRating: parsed.data.speedRating || null,
        specifications: JSON.stringify(parsed.data.specifications ?? {}),
      },
      include: { brand: true, category: true },
    });
    res.status(201).json(created);
  } catch (err: any) {
    if (err?.code === 'P2002') {
      res.status(409).json({ error: 'A product with that SKU already exists' });
      return;
    }
    console.error('POST /admin/products failed:', err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

router.patch('/products/:id', async (req, res) => {
  const parsed = productUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product update', details: parsed.error.flatten() });
    return;
  }
  try {
    const data: Record<string, any> = { ...parsed.data };
    if (parsed.data.specifications !== undefined) {
      data.specifications = JSON.stringify(parsed.data.specifications);
    }
    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data,
      include: { brand: true, category: true },
    });
    res.json(updated);
  } catch (err) {
    console.error('PATCH /admin/products/:id failed:', err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

router.patch('/products/:id/quick', async (req, res) => {
  const parsed = productQuickPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid price/inventory values' });
    return;
  }
  try {
    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data: parsed.data,
      include: { brand: true, category: true },
    });
    res.json(updated);
  } catch (err) {
    console.error('PATCH /admin/products/:id/quick failed:', err);
    res.status(500).json({ error: 'Failed to update price/inventory' });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /admin/products/:id failed:', err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// CATEGORIES CRUD
router.post('/categories', async (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid category data', details: parsed.error.flatten() });
    return;
  }
  try {
    const created = await prisma.category.create({ data: { ...parsed.data, description: parsed.data.description || null } });
    res.status(201).json(created);
  } catch (err: any) {
    if (err?.code === 'P2002') {
      res.status(409).json({ error: 'Category slug already exists' });
      return;
    }
    res.status(500).json({ error: 'Failed to create category' });
  }
});

router.delete('/categories/:id', async (req, res) => {
  try {
    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ deleted: true });
  } catch {
    res.status(400).json({ error: 'Cannot delete category with linked products' });
  }
});

// BRANDS CRUD
router.post('/brands', async (req, res) => {
  const parsed = brandSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid brand data', details: parsed.error.flatten() });
    return;
  }
  try {
    const created = await prisma.brand.create({
      data: {
        ...parsed.data,
        country: parsed.data.country || null,
        description: parsed.data.description || null,
      },
    });
    res.status(201).json(created);
  } catch (err: any) {
    if (err?.code === 'P2002') {
      res.status(409).json({ error: 'Brand already exists' });
      return;
    }
    res.status(500).json({ error: 'Failed to create brand' });
  }
});

router.delete('/brands/:id', async (req, res) => {
  try {
    await prisma.brand.delete({ where: { id: req.params.id } });
    res.json({ deleted: true });
  } catch {
    res.status(400).json({ error: 'Cannot delete brand with linked products' });
  }
});

// OFFERS & BANNERS CRUD
router.get('/offers', async (_req, res) => {
  const offers = await prisma.offerBanner.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] });
  res.json(offers);
});

router.post('/offers', async (req, res) => {
  const parsed = offerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid offer fields', details: parsed.error.flatten() });
    return;
  }
  try {
    const created = await prisma.offerBanner.create({
      data: { ...parsed.data, discountLabel: parsed.data.discountLabel || null },
    });
    res.status(201).json(created);
  } catch {
    res.status(500).json({ error: 'Failed to create offer' });
  }
});

router.patch('/offers/:id', async (req, res) => {
  const parsed = offerSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid offer update' });
    return;
  }
  try {
    const updated = await prisma.offerBanner.update({ where: { id: req.params.id }, data: parsed.data });
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update offer' });
  }
});

router.delete('/offers/:id', async (req, res) => {
  try {
    await prisma.offerBanner.delete({ where: { id: req.params.id } });
    res.json({ deleted: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete offer' });
  }
});

// ORDERS MANAGEMENT
router.get('/orders', async (_req, res) => {
  const orders = await prisma.order.findMany({ include: { items: true }, orderBy: { createdAt: 'desc' } });
  res.json(orders);
});

router.patch('/orders/:id/status', async (req, res) => {
  const parsed = orderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order status' });
    return;
  }
  try {
    const updated = await prisma.order.update({
      where: { id: req.params.id },
      data: { status: parsed.data.status },
      include: { items: true },
    });
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// SERVICE BOOKINGS MANAGEMENT
router.get('/bookings', async (_req, res) => {
  const bookings = await prisma.serviceBooking.findMany({
    include: { service: { select: { nameEn: true, nameTa: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(bookings);
});

router.patch('/bookings/:id/status', async (req, res) => {
  const parsed = bookingStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid booking status' });
    return;
  }
  try {
    const updated = await prisma.serviceBooking.update({
      where: { id: req.params.id },
      data: { status: parsed.data.status },
      include: { service: { select: { nameEn: true, nameTa: true } } },
    });
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update booking status' });
  }
});

// ENQUIRIES MANAGEMENT
router.get('/enquiries', async (_req, res) => {
  const enquiries = await prisma.enquiry.findMany({
    include: { product: { select: { id: true, model: true, tyreSize: true, brand: { select: { name: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(enquiries);
});

router.patch('/enquiries/:id', async (req, res) => {
  const parsed = enquiryStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid enquiry update' });
    return;
  }
  try {
    const updated = await prisma.enquiry.update({
      where: { id: req.params.id },
      data: { status: parsed.data.status, adminNotes: parsed.data.adminNotes ?? undefined },
    });
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update enquiry' });
  }
});

// CUSTOMERS RECORDS
router.get('/customers', async (_req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      firebaseUid: true,
      createdAt: true,
      _count: { select: { orders: true, addresses: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(users);
});

export default router;
