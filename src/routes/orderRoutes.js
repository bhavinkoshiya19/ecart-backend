import { Router } from 'express';
import { createOrder, getOrder, listOrders, payOrder } from '../controllers/orderController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema, orderIdParamsSchema, payOrderSchema } from '../validation/schemas.js';

const router = Router();
router.use(requireAuth);
router.post('/', validate({ body: createOrderSchema }), createOrder);
router.get('/', listOrders);
router.get('/:id', validate({ params: orderIdParamsSchema }), getOrder);
router.post('/:id/pay', validate({ params: orderIdParamsSchema, body: payOrderSchema }), payOrder);

export default router;
