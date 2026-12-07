import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { priceOf } from '../lib/catalog.js';

const router = Router();

router.use(requireAuth);

// Bounds reject malformed legacy claims, but cannot establish that a learning
// event happened. Until the server owns verifiable completions, /earn fails
// closed instead of trusting client-selected amounts.
const MAX_XP_PER_CALL = 200;
const MAX_COINS_PER_CALL = 100;

const earnSchema = z.object({
  xp: z.number().int().min(0).max(MAX_XP_PER_CALL),
  coins: z.number().int().min(0).max(MAX_COINS_PER_CALL),
});

// POST /api/economy/earn
router.post('/earn', validate({ body: earnSchema }), (req, res) => {
  res.status(403).json({ error: 'Unverified earnings are disabled' });
});

// `price` may still be sent by older clients; it is ignored. The price always comes from src/lib/catalog.js.
const spendSchema = z.object({
  itemType: z.string().trim().min(1).max(60),
  itemId: z.string().trim().min(1).max(120),
  price: z.number().int().min(0).max(1_000_000).optional(),
});

// POST /api/economy/spend — transactional; 404 unknown item, 400 if insufficient coins, 409 if already owned.
router.post('/spend', validate({ body: spendSchema }), async (req, res, next) => {
  try {
    const { itemType, itemId } = req.body;
    const price = priceOf(itemType, itemId);
    if (price == null) return res.status(404).json({ error: 'Unknown item' });

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: req.user.id } });
      if (!user) {
        const err = new Error('User not found');
        err.status = 404;
        throw err;
      }

      const owned = await tx.unlock.findFirst({ where: { userId: req.user.id, itemType, itemId } });
      if (owned) {
        const err = new Error('Item already unlocked');
        err.status = 409;
        throw err;
      }

      if (user.coins < price) {
        const err = new Error('Insufficient coins');
        err.status = 400;
        throw err;
      }

      const updatedUser = price > 0
        ? await tx.user.update({ where: { id: req.user.id }, data: { coins: { decrement: price } } })
        : user;

      const unlock = await tx.unlock.create({
        data: {
          userId: req.user.id,
          itemType,
          itemId,
        },
      });

      return { coins: updatedUser.coins, price, unlock };
    });

    res.json(result);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
});

// GET /api/economy/unlocks
router.get('/unlocks', async (req, res, next) => {
  try {
    const unlocks = await prisma.unlock.findMany({ where: { userId: req.user.id } });
    res.json({ unlocks });
  } catch (err) {
    next(err);
  }
});

export default router;
