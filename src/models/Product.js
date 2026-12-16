import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    stock: { type: Number, required: true, min: 0, validate: Number.isInteger },
    rating: { type: Number, default: 0, min: 0, max: 5 },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', category: 1 });
productSchema.index({ category: 1, price: 1, _id: 1 });

export default mongoose.model('Product', productSchema);
