import { Router } from 'express';
import { prisma } from '../prisma.ts';
import {
  hashPassword,
  requireCustomerAuth,
  signToken,
  verifyPassword,
  type AuthenticatedRequest,
} from '../auth.ts';
import { addressSchema, customerLoginSchema, customerRegisterSchema } from '../validation.ts';
import { z } from 'zod';

const router = Router();

function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

router.post('/register', async (req, res) => {
  const parsed = customerRegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration details', details: parsed.error.flatten() });
    return;
  }
  try {
    const phone = sanitizePhone(parsed.data.phone);
    const email = parsed.data.email ? parsed.data.email.toLowerCase() : null;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ phone }, ...(email ? [{ email }] : [])],
      },
    });
    if (existing) {
      res.status(409).json({ error: 'An account with this phone number or email already exists' });
      return;
    }

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        phone,
        email,
        passwordHash: hashPassword(parsed.data.password),
        role: 'CUSTOMER',
      },
      select: { id: true, name: true, phone: true, email: true, firebaseUid: true, createdAt: true },
    });

    const token = signToken({
      sub: user.id,
      role: 'CUSTOMER',
      name: user.name,
      email: user.email ?? undefined,
    });

    res.status(201).json({ token, user });
  } catch (err) {
    console.error('POST /customer/register failed:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  const parsed = customerLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter phone/email and password' });
    return;
  }
  try {
    const idRaw = parsed.data.identifier.trim();
    const isEmail = idRaw.includes('@');
    const user = await prisma.user.findFirst({
      where: isEmail ? { email: idRaw.toLowerCase() } : { phone: sanitizePhone(idRaw) },
    });

    if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const token = signToken({
      sub: user.id,
      role: 'CUSTOMER',
      name: user.name,
      email: user.email ?? undefined,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        firebaseUid: user.firebaseUid,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error('POST /customer/login failed:', err);
    res.status(500).json({ error: 'Sign-in failed' });
  }
});

router.get('/me', requireCustomerAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.auth!.sub },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        firebaseUid: true,
        createdAt: true,
        addresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] },
      },
    });
    if (!user) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    res.json(user);
  } catch (err) {
    console.error('GET /customer/me failed:', err);
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().optional().or(z.literal('')),
});

router.patch('/me', requireCustomerAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile details' });
    return;
  }
  try {
    const updated = await prisma.user.update({
      where: { id: req.auth!.sub },
      data: {
        name: parsed.data.name,
        email: parsed.data.email ? parsed.data.email.toLowerCase() : null,
      },
      select: { id: true, name: true, phone: true, email: true, firebaseUid: true, createdAt: true },
    });
    res.json(updated);
  } catch (err) {
    console.error('PATCH /customer/me failed:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.get('/orders', requireCustomerAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.auth!.sub },
      select: { id: true, phone: true },
    });
    if (!user) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    const orders = await prisma.order.findMany({
      where: {
        OR: [{ userId: user.id }, { customerPhone: user.phone }],
      },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (err) {
    console.error('GET /customer/orders failed:', err);
    res.status(500).json({ error: 'Failed to load orders' });
  }
});

router.post('/addresses', requireCustomerAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid address fields', details: parsed.error.flatten() });
    return;
  }
  try {
    if (parsed.data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.auth!.sub },
        data: { isDefault: false },
      });
    }
    const created = await prisma.address.create({
      data: {
        ...parsed.data,
        line2: parsed.data.line2 || null,
        userId: req.auth!.sub,
      },
    });
    res.status(201).json(created);
  } catch (err) {
    console.error('POST /customer/addresses failed:', err);
    res.status(500).json({ error: 'Failed to save address' });
  }
});

router.delete('/addresses/:id', requireCustomerAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const existing = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.auth!.sub },
    });
    if (!existing) {
      res.status(404).json({ error: 'Address not found' });
      return;
    }
    await prisma.address.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /customer/addresses/:id failed:', err);
    res.status(500).json({ error: 'Failed to delete address' });
  }
});

export default router;
