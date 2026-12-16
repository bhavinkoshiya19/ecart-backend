import Joi from 'joi';

const objectId = Joi.string().hex().length(24);
const password = Joi.string()
  .max(72)
  .custom((value, helpers) =>
    Buffer.byteLength(value, 'utf8') <= 72
      ? value
      : helpers.message('Password must be at most 72 UTF-8 bytes')
  )
  .messages({ 'string.max': 'Password must be at most 72 UTF-8 bytes' });

export const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  email: Joi.string().trim().lowercase().email().max(254).required(),
  password: password.min(8).required(),
}).unknown(false);

export const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().max(254).required(),
  password: password.min(1).required(),
}).unknown(false);

const productFields = {
  name: Joi.string().trim().min(1).max(140),
  description: Joi.string().trim().min(1).max(4000),
  price: Joi.number().min(0),
  image: Joi.string().trim().min(1).max(2048),
  category: Joi.string().trim().min(1).max(60),
  stock: Joi.number().integer().min(0),
  rating: Joi.number().min(0).max(5),
};

export const createProductSchema = Joi.object({
  name: productFields.name.required(),
  description: productFields.description.required(),
  price: productFields.price.required(),
  image: productFields.image.required(),
  category: productFields.category.required(),
  stock: productFields.stock.required(),
  rating: productFields.rating,
}).unknown(false);

export const updateProductSchema = Joi.object(productFields).min(1).unknown(false);

export const productIdParamsSchema = Joi.object({
  id: objectId.required(),
}).unknown(false);

export const productListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).max(100000).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  search: Joi.string().trim().max(100).allow(''),
  category: Joi.string().trim().max(60).allow(''),
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0),
  sort: Joi.string().valid('price-asc', 'price-desc'),
})
  .unknown(false)
  .custom((query, helpers) => {
    if (query.minPrice !== undefined && query.maxPrice !== undefined && query.minPrice > query.maxPrice) {
      return helpers.error('any.invalid', { message: 'minPrice must not exceed maxPrice' });
    }
    return query;
  })
  .messages({ 'any.invalid': '{{#message}}' });

export const addToCartSchema = Joi.object({
  productId: objectId.required(),
  quantity: Joi.number().integer().min(1).max(1000).default(1),
}).unknown(false);

export const updateCartItemSchema = Joi.object({
  quantity: Joi.number().integer().min(1).max(1000).required(),
}).unknown(false);

export const productIdCartParamsSchema = Joi.object({
  productId: objectId.required(),
}).unknown(false);

export const shippingAddressSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(100).required(),
  address: Joi.string().trim().min(3).max(250).required(),
  city: Joi.string().trim().min(1).max(100).required(),
  postalCode: Joi.string().trim().min(1).max(30).required(),
  country: Joi.string().trim().min(1).max(100).required(),
}).unknown(false);

const paymentDetailsSchema = Joi.object({
  cardHolder: Joi.string().trim().min(2).max(100),
  cardNumber: Joi.string()
    .trim()
    .replace(/\s+/g, '')
    .pattern(/^\d{13,19}$/)
    .messages({ 'string.pattern.base': 'Card number must be 13 to 19 digits' }),
  expiry: Joi.string()
    .trim()
    .pattern(/^(0[1-9]|1[0-2])\/\d{2}$/)
    .messages({ 'string.pattern.base': 'Expiry must be in MM/YY format' }),
  cvv: Joi.string()
    .trim()
    .pattern(/^\d{3,4}$/)
    .messages({ 'string.pattern.base': 'CVV must be 3 or 4 digits' }),
  upiId: Joi.string()
    .trim()
    .pattern(/^[\w.-]+@[\w.-]+$/)
    .max(100)
    .messages({ 'string.pattern.base': 'Enter a valid UPI ID (e.g. name@upi)' }),
}).unknown(false);

function validatePaymentFields(value, helpers) {
  const { paymentMethod, paymentDetails = {} } = value;
  if (paymentMethod === 'card') {
    if (!paymentDetails.cardHolder || !paymentDetails.cardNumber || !paymentDetails.expiry || !paymentDetails.cvv) {
      return helpers.error('any.invalid', {
        message: 'Cardholder name, card number, expiry, and CVV are required for card payments',
      });
    }
  }
  if (paymentMethod === 'upi' && !paymentDetails.upiId) {
    return helpers.error('any.invalid', { message: 'UPI ID is required for UPI payments' });
  }
  return value;
}

export const createOrderSchema = Joi.object({
  shippingAddress: shippingAddressSchema.required(),
  paymentMethod: Joi.string().valid('card', 'upi', 'cod').default('cod'),
  paymentDetails: paymentDetailsSchema,
})
  .unknown(false)
  .custom(validatePaymentFields)
  .messages({ 'any.invalid': '{{#message}}' });

export const payOrderSchema = Joi.object({
  paymentMethod: Joi.string().valid('card', 'upi').required(),
  paymentDetails: paymentDetailsSchema.required(),
})
  .unknown(false)
  .custom(validatePaymentFields)
  .messages({ 'any.invalid': '{{#message}}' });

export const orderIdParamsSchema = Joi.object({
  id: objectId.required(),
}).unknown(false);
