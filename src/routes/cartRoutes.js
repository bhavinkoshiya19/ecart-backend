import { Router } from 'express';
import { addToCart, clearCart, getCart, removeCartItem, updateCartItem } from '../controllers/cartController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { addToCartSchema, productIdCartParamsSchema, updateCartItemSchema } from '../validation/schemas.js';

const router = Router();
router.use(requireAuth);
router.get('/', getCart);
router.post('/', validate({ body: addToCartSchema }), addToCart);
router.delete('/', clearCart);
router.put(
  '/:productId',
  validate({ params: productIdCartParamsSchema, body: updateCartItemSchema }),
  updateCartItem
);
router.delete('/:productId', validate({ params: productIdCartParamsSchema }), removeCartItem);

export default router;
