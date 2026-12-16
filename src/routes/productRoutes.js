import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProduct,
  listCategories,
  listProducts,
  updateProduct,
} from '../controllers/productController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createProductSchema,
  productIdParamsSchema,
  productListQuerySchema,
  updateProductSchema,
} from '../validation/schemas.js';

const router = Router();
router.get('/', validate({ query: productListQuerySchema }), listProducts);
router.get('/categories', listCategories);
router.get('/:id', validate({ params: productIdParamsSchema }), getProduct);
router.post('/', requireAuth, requireAdmin, validate({ body: createProductSchema }), createProduct);
router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  validate({ params: productIdParamsSchema, body: updateProductSchema }),
  updateProduct
);
router.delete('/:id', requireAuth, requireAdmin, validate({ params: productIdParamsSchema }), deleteProduct);

export default router;
