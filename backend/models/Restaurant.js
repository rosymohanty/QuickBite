const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  name: { type: String, required: true },

  // ✅ FIXED: Added missing type and businessType
  type: {
    type: String,
    enum: ["Restaurant", "Cloud Kitchen"],
    default: "Restaurant"
  },
  businessType: {
    type: String,
    enum: ["restaurant", "cloud_kitchen"],
    default: "restaurant"
  },

  // ✅ FIXED: Added isApproved
  isApproved: { type: Boolean, default: false },

  // ✅ FIXED: Added address object
  address: {
    street: { type: String, default: "" },
    city:   { type: String, default: "" },
    pincode:{ type: String, default: "" },
    state:  { type: String, default: "" }
  },

  cuisine:     [String],
  rating:      { type: Number,  default: 4.0 },
  reviewCount: { type: Number,  default: 0 },
  deliveryTime:{ type: Number,  default: 30 },
  priceForTwo: { type: Number,  default: 500 },
  image:       String,
  logo:        String,
  coverImage:  String,
  isOpen:      { type: Boolean, default: true },
  isActive:    { type: Boolean, default: true },
  isFeatured:  { type: Boolean, default: false },
  isTrending:  { type: Boolean, default: false },
  description: String,
  phone:       String,
  minOrder:    { type: Number,  default: 199 },
  offer:       String,
  discount:    String,

  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: [85.8245, 20.2961]
    },
    address: String,
    city:    String,
    area:    String,
    pincode: String
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

restaurantSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Restaurant', restaurantSchema);