import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

function buildPaymentRecord(paymentMethod, paymentDetails = {}) {
  if (paymentMethod === 'cod') {
    return { paymentStatus: 'pending', paymentDetails: undefined };
  }

  const transactionId = `TXN-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const details = { transactionId, paidAt: new Date() };
  if (paymentMethod === 'card' && paymentDetails.cardNumber) {
    details.cardLast4 = paymentDetails.cardNumber.slice(-4);
  }
  if (paymentMethod === 'upi' && paymentDetails.upiId) {
    details.upiId = paymentDetails.upiId;
  }

  return { paymentStatus: 'paid', paymentDetails: details };
}

export async function createOrder(req, res, next) {
  const changedStock = [];
  try {
    const { shippingAddress, paymentMethod = 'cod', paymentDetails } = req.validated.body;

    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    if (!cart?.items.length) {
      return res.status(400).json({ success: false, message: 'Your cart is empty' });
    }

    const orderItems = [];
    for (const item of cart.items) {
      const product = item.product;
      if (!product) {
        throw Object.assign(new Error('A product in your cart is no longer available'), { status: 409 });
      }
      const result = await Product.updateOne(
        { _id: product.id, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );
      if (result.modifiedCount !== 1) {
        throw Object.assign(new Error(`${product.name} does not have enough stock`), { status: 409 });
      }
      changedStock.push({ id: product.id, quantity: item.quantity });
      orderItems.push({
        product: product.id,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity: item.quantity,
      });
    }

    const totalAmount = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const payment = buildPaymentRecord(paymentMethod, paymentDetails);
    const order = await Order.create({
      user: req.user.id,
      items: orderItems,
      shippingAddress,
      totalAmount,
      paymentMethod,
      paymentStatus: payment.paymentStatus,
      paymentDetails: payment.paymentDetails,
    });
    await Cart.updateOne({ user: req.user.id }, { $set: { items: [] } });
    res.status(201).json({ success: true, order });
  } catch (error) {
    await Promise.all(
      changedStock.map(({ id, quantity }) =>
        Product.updateOne({ _id: new mongoose.Types.ObjectId(id) }, { $inc: { stock: quantity } })
      )
    );
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  }
}

export async function listOrders(req, res, next) {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
}

export async function getOrder(req, res, next) {
  try {
    const order = await Order.findOne({ _id: req.validated.params.id, user: req.user.id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
}

export async function payOrder(req, res, next) {
  try {
    const order = await Order.findOne({ _id: req.validated.params.id, user: req.user.id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'Order is already paid' });
    }

    const { paymentMethod, paymentDetails } = req.validated.body;
    const payment = buildPaymentRecord(paymentMethod, paymentDetails);
    order.paymentMethod = paymentMethod;
    order.paymentStatus = payment.paymentStatus;
    order.paymentDetails = payment.paymentDetails;
    await order.save();

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
}
