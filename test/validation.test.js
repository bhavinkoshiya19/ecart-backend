import assert from 'node:assert/strict';
import test from 'node:test';
import { validate } from '../src/middleware/validate.js';
import {
  addToCartSchema,
  createOrderSchema,
  orderIdParamsSchema,
  payOrderSchema,
  productListQuerySchema,
  registerSchema,
} from '../src/validation/schemas.js';

function runValidation(parts, input) {
  const req = { ...input };
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  let nextCalled = false;

  validate(parts)(req, res, () => {
    nextCalled = true;
  });

  return { req, res, nextCalled };
}

test('validates, trims, and normalizes request bodies before controllers', () => {
  const { req, nextCalled } = runValidation(
    { body: registerSchema },
    { body: { name: '  Sam Taylor  ', email: '  SAM@example.com ', password: 'a-valid-password' } }
  );

  assert.equal(nextCalled, true);
  assert.deepEqual(req.validated.body, {
    name: 'Sam Taylor',
    email: 'sam@example.com',
    password: 'a-valid-password',
  });
});

test('converts query values and applies schema defaults', () => {
  const { req, nextCalled } = runValidation(
    { query: productListQuerySchema },
    { query: { page: '2' } }
  );

  assert.equal(nextCalled, true);
  assert.equal(req.validated.query.page, 2);
  assert.equal(req.validated.query.limit, 10);
});

test('returns field errors for invalid ranges without calling next', () => {
  const { res, nextCalled } = runValidation(
    { query: productListQuerySchema },
    { query: { minPrice: '40', maxPrice: '20' } }
  );

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.errors.length > 0);
});

test('rejects unknown body fields and malformed route IDs', () => {
  const invalidBody = runValidation(
    { body: registerSchema },
    { body: { name: 'Sam Taylor', email: 'sam@example.com', password: 'a-valid-password', role: 'admin' } }
  );
  const invalidParams = runValidation(
    { params: orderIdParamsSchema },
    { params: { id: 'not-an-object-id' } }
  );

  assert.equal(invalidBody.res.statusCode, 400);
  assert.equal(invalidParams.res.statusCode, 400);
});

test('applies defaults and enforces the bcrypt UTF-8 byte limit', () => {
  const cart = runValidation(
    { body: addToCartSchema },
    { body: { productId: '0123456789abcdef01234567' } }
  );
  const password = runValidation(
    { body: registerSchema },
    { body: { name: 'Sam Taylor', email: 'sam@example.com', password: 'é'.repeat(40) } }
  );

  assert.equal(cart.req.validated.body.quantity, 1);
  assert.equal(password.res.statusCode, 400);
  assert.match(password.res.body.errors[0].message, /72 UTF-8 bytes/);
});

test('validates order payment methods and required payment details', () => {
  const shippingAddress = {
    fullName: 'Sam Taylor',
    address: '221B Baker Street',
    city: 'London',
    postalCode: 'NW1 6XE',
    country: 'UK',
  };

  const cod = runValidation(
    { body: createOrderSchema },
    { body: { shippingAddress, paymentMethod: 'cod' } }
  );
  const missingCard = runValidation(
    { body: createOrderSchema },
    { body: { shippingAddress, paymentMethod: 'card' } }
  );
  const validUpi = runValidation(
    { body: payOrderSchema },
    { body: { paymentMethod: 'upi', paymentDetails: { upiId: 'sam@okaxis' } } }
  );

  assert.equal(cod.nextCalled, true);
  assert.equal(cod.req.validated.body.paymentMethod, 'cod');
  assert.equal(missingCard.nextCalled, false);
  assert.equal(missingCard.res.statusCode, 400);
  assert.equal(validUpi.nextCalled, true);
});
