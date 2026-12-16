import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

export async function getCart(req, res, next) {
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    res.json({ success: true, items: cart?.items ?? [] });
  } catch (error) {
    next(error);
  }
}

export async function addToCart(req, res, next) {
  try {
    const { productId, quantity } = req.validated.body;
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) cart = new Cart({ user: req.user.id, items: [] });
    const item = cart.items.find((entry) => entry.product.toString() === productId);
    const requestedQuantity = (item?.quantity ?? 0) + quantity;
    if (requestedQuantity > product.stock) {
      return res.status(409).json({ success: false, message: 'Requested quantity exceeds available stock' });
    }
    if (item) item.quantity = requestedQuantity;
    else cart.items.push({ product: productId, quantity });
    await cart.save();
    await cart.populate('items.product');
    res.status(200).json({ success: true, items: cart.items });
  } catch (error) {
    next(error);
  }
}

export async function updateCartItem(req, res, next) {
  try {
    const { quantity } = req.validated.body;
    const { productId } = req.validated.params;
    const [product, cart] = await Promise.all([
      Product.findById(productId),
      Cart.findOne({ user: req.user.id }),
    ]);
    if (!product || !cart) {
      return res.status(404).json({ success: false, message: 'Cart item not found' });
    }
    if (quantity > product.stock) {
      return res.status(409).json({ success: false, message: 'Requested quantity exceeds available stock' });
    }
    const item = cart.items.find((entry) => entry.product.toString() === productId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Cart item not found' });
    }
    item.quantity = quantity;
    await cart.save();
    await cart.populate('items.product');
    res.json({ success: true, items: cart.items });
  } catch (error) {
    next(error);
  }
}

export async function removeCartItem(req, res, next) {
  try {
    const cart = await Cart.findOneAndUpdate(
      { user: req.user.id },
      { $pull: { items: { product: req.validated.params.productId } } },
      { new: true }
    ).populate('items.product');
    res.json({ success: true, items: cart?.items ?? [] });
  } catch (error) {
    next(error);
  }
}

export async function clearCart(req, res, next) {
  try {
    await Cart.updateOne({ user: req.user.id }, { $set: { items: [] } });
    res.json({ success: true, items: [] });
  } catch (error) {
    next(error);
  }
}
