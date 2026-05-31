const mongoose = require("mongoose");
const Order = require("../models/Order");
const Review = require("../models/Review");
const MenuItem = require("../models/menuItem");
const cloudinary = require("../config/cloudinary");
const Category = require("../models/Category");
const Inventory = require("../models/Inventory");
const Payout = require("../models/payoutModel");
const User = require("../models/userModel");
const Restaurant = require("../models/Restaurant");
const Razorpay = require("razorpay");
const Transaction = require("../models/Transaction");
const Coupon = require("../models/Coupon");
const Setting = require("../models/Setting");
const crypto = require('crypto');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY,
  key_secret: process.env.RAZORPAY_SECRET
});

// ==================== USER MANAGEMENT ====================

const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const users = await User.find()
      .select("-password")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });
      
    const total = await User.countDocuments();
    
    res.status(200).json({
      success: true,
      total,
      page,
      users,
    });
  } catch (error) {
    console.error('Error in getAllUsers:', error);
    res.status(500).json({ message: error.message });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    user.name = name || user.name;
    user.email = email || user.email;
    user.phone = phone || user.phone;
    const updatedUser = await user.save();
    res.json({ message: "User updated", user: updatedUser });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    await user.deleteOne();
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const blockUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    user.isBlocked = true;
    await user.save();
    res.json({ message: "User blocked" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const unblockUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    user.isBlocked = false;
    await user.save();
    res.json({ message: "User unblocked" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUserStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const blockedUsers = await User.countDocuments({ isBlocked: true });
    const vendors = await User.countDocuments({ role: "vendor" });
    const customers = await User.countDocuments({ role: "customer" });
    const deliveryPartners = await User.countDocuments({ role: "delivery" });
    
    res.json({ 
      success: true,
      totalUsers, 
      blockedUsers,
      vendors,
      customers,
      deliveryPartners
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyProfile = async (req, res) => {
  try {
    const admin = await User.findById(req.user.id).select("-password");
    if (!admin) return res.status(404).json({ message: "Admin not found" });
    res.json({ success: true, admin });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateMyProfile = async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    const admin = await User.findById(req.user.id);
    if (!admin) return res.status(404).json({ message: "Admin not found" });
    admin.name = name || admin.name;
    admin.email = email || admin.email;
    admin.phone = phone || admin.phone;
    await admin.save();
    res.json({
      success: true,
      message: "Profile updated successfully",
      admin: { _id: admin._id, name: admin.name, email: admin.email, phone: admin.phone }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== RESTAURANT/VENDOR MANAGEMENT ====================

const getAllRestaurants = async (req, res) => {
  try {
    console.log("=== getAllRestaurants called ===");
    const vendors = await User.find({ role: "vendor" }).select("-password").sort({ createdAt: -1 });
    
    const restaurantList = vendors.map(vendor => ({
      _id: vendor._id,
      name: vendor.restaurantName || vendor.name,
      restaurantName: vendor.restaurantName || vendor.name,
      ownerName: vendor.name,
      cuisine: vendor.cuisine || "Multi-Cuisine",
      isApproved: vendor.isApproved === true,
      isActive: vendor.isActive !== false,
      email: vendor.email,
      phone: vendor.phone,
      address: vendor.address,
      logo: vendor.logo,
      businessType: vendor.businessType || "restaurant",
      createdAt: vendor.createdAt
    }));
    
    res.status(200).json({ success: true, data: restaurantList });
  } catch (error) {
    console.error('Error in getAllRestaurants:', error);
    res.status(500).json({ success: false, message: error.message, data: [] });
  }
};

const getRestaurantById = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });
    res.json(restaurant);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.create(req.body);
    res.status(201).json({ message: "Restaurant created", restaurant });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ message: "Not found" });
    Object.assign(restaurant, req.body);
    await restaurant.save();
    res.json({ message: "Restaurant updated", restaurant });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ message: "Not found" });
    await restaurant.deleteOne();
    res.json({ message: "Restaurant deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const toggleRestaurantStatus = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ message: "Not found" });
    restaurant.isActive = !restaurant.isActive;
    await restaurant.save();
    res.json({ message: "Status updated", isActive: restaurant.isActive });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getRestaurantOrders = async (req, res) => {
  try {
    const orders = await Order.find({ restaurant: req.params.id })
      .populate("user", "name")
      .sort({ createdAt: -1 });
    res.json({ count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getPendingRestaurants = async (req, res) => {
  try {
    console.log("=== getPendingRestaurants called ===");
    const pendingVendors = await User.find({ 
      role: "vendor",
      isApproved: { $ne: true }
    }).select("-password").sort({ createdAt: -1 });
    
    const pendingList = pendingVendors.map(vendor => ({
      _id: vendor._id,
      name: vendor.restaurantName || vendor.name,
      restaurantName: vendor.restaurantName || vendor.name,
      ownerName: vendor.name,
      cuisine: vendor.cuisine || "Not specified",
      email: vendor.email,
      phone: vendor.phone,
      isApproved: vendor.isApproved || false,
      isActive: vendor.isActive !== false,
      createdAt: vendor.createdAt
    }));
    
    res.status(200).json({ success: true, data: pendingList });
  } catch (error) {
    console.error('Error in getPendingRestaurants:', error);
    res.status(500).json({ success: false, message: error.message, data: [] });
  }
};

const approveRestaurant = async (req, res) => {
  try {
    const vendorId = req.params.id;
    const vendor = await User.findById(vendorId);
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });
    
    vendor.isApproved = true;
    vendor.isActive = true;
    vendor.approvedAt = new Date();
    await vendor.save();
    
    res.json({ success: true, message: "Vendor approved successfully" });
  } catch (error) {
    console.error('Error in approveRestaurant:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const rejectRestaurant = async (req, res) => {
  try {
    const vendorId = req.params.id;
    const { reason } = req.body;
    const vendor = await User.findById(vendorId);
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });
    
    vendor.isApproved = false;
    vendor.isActive = false;
    vendor.rejectionReason = reason || "No reason provided";
    await vendor.save();
    
    res.json({ success: true, message: "Vendor rejected successfully" });
  } catch (error) {
    console.error('Error in rejectRestaurant:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const toggleVendorStatus = async (req, res) => {
  try {
    const vendorId = req.params.id;
    const vendor = await User.findById(vendorId);
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });
    
    vendor.isActive = !vendor.isActive;
    await vendor.save();
    
    res.json({ success: true, message: `Vendor ${vendor.isActive ? 'activated' : 'deactivated'} successfully` });
  } catch (error) {
    console.error('Error in toggleVendorStatus:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteVendor = async (req, res) => {
  try {
    const vendorId = req.params.id;
    const vendor = await User.findById(vendorId);
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });
    
    await Restaurant.deleteOne({ owner: vendorId });
    await MenuItem.deleteMany({ vendor: vendorId });
    await vendor.deleteOne();
    
    res.json({ success: true, message: "Vendor deleted successfully" });
  } catch (error) {
    console.error('Error in deleteVendor:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getRestaurantMenu = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurant = await Restaurant.findById(id);
    if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });
    
    const items = await MenuItem.find({ restaurant: id, isAvailable: true })
      .populate("category", "name")
      .sort({ createdAt: -1 });
    res.json({ count: items.length, items });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const searchMenuItems = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(400).json({ message: "Search query required" });
    
    const items = await MenuItem.find({
      name: { $regex: q, $options: "i" },
      isAvailable: true,
    }).populate("restaurant", "name").populate("category", "name");
    
    res.json({ count: items.length, items });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== MENU ITEM MANAGEMENT ====================

const createMenuItem = async (req, res) => {
  try {
    const { name, price, restaurant, category } = req.body;
    if (!name || !price || !restaurant || !category) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    
    const item = await MenuItem.create({
      name, price, restaurant, category,
      description: req.body.description,
      image: req.file ? req.file.path : null,
    });
    
    res.status(201).json({ message: "Menu item created", item });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateMenuItem = async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    
    item.name = req.body.name || item.name;
    item.price = req.body.price || item.price;
    item.category = req.body.category || item.category;
    item.description = req.body.description || item.description;
    if (req.file) item.image = req.file.path;
    await item.save();
    
    res.json({ message: "Menu item updated", item });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteMenuItem = async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    await item.deleteOne();
    res.json({ message: "Menu item deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const toggleAvailability = async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    item.isAvailable = !item.isAvailable;
    await item.save();
    res.json({ message: "Availability updated", isAvailable: item.isAvailable });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== ORDER MANAGEMENT ====================

const placeOrder = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("cart.items.menuItem");
    if (!user || !user.cart?.items?.length) {
      return res.status(400).json({ message: "Cart is empty" });
    }
    
    const defaultAddress = user.addresses.find(a => a.isDefault);
    if (!defaultAddress) return res.status(400).json({ message: "No default address" });
    
    const totalAmount = user.cart.items.reduce((sum, i) => {
      return sum + (i.menuItem?.price || 0) * i.quantity;
    }, 0);
    
    const vendorId = user.cart.items[0]?.menuItem?.vendor || null;
    const restaurantId = user.cart.items[0]?.menuItem?.restaurant || null;
    
    const order = await Order.create({
      user: user._id,
      vendor: vendorId,
      restaurant: restaurantId,
      items: user.cart.items.map(i => ({
        menuItem: i.menuItem._id,
        name: i.menuItem.name,
        price: i.menuItem.price,
        quantity: i.quantity,
      })),
      totalAmount,
      address: defaultAddress,
      status: "pending",
      paymentStatus: "pending",
      orderId: `ORD${Date.now()}${Math.floor(Math.random() * 1000)}`,
    });
    
    user.cart.items = [];
    user.cart.totalAmount = 0;
    user.cart.coupon = null;
    await user.save();
    
    res.status(201).json({ success: true, message: "Order placed", order });
  } catch (error) {
    console.error('Error in placeOrder:', error);
    res.status(500).json({ message: error.message });
  }
};

const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("items.menuItem")
      .populate("user", "name email");
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.user._id.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Unauthorized" });
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .populate("items.menuItem")
      .sort({ createdAt: -1 });
    res.json({ count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }
    if (order.status !== "pending") {
      return res.status(400).json({ message: "Cannot cancel this order" });
    }
    order.status = "cancelled";
    await order.save();
    res.json({ message: "Order cancelled", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const { status, date, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== "all") filter.status = status;
    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      filter.createdAt = { $gte: start, $lte: end };
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [orders, total] = await Promise.all([
      Order.find(filter).populate("user", "name email").sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Order.countDocuments(filter)
    ]);
    
    res.json({ success: true, count: orders.length, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)), orders });
  } catch (error) {
    console.error('Error in getAllOrders:', error);
    res.status(500).json({ message: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["pending", "accepted", "preparing", "out_for_delivery", "delivered", "cancelled", "completed"];
    if (!validStatuses.includes(status)) return res.status(400).json({ message: "Invalid status" });
    
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    order.status = status;
    await order.save();
    res.json({ message: "Order status updated", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getLiveOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      status: { $in: ["pending", "confirmed", "preparing", "ready", "out_for_delivery", "accepted"] }
    }).populate("user", "name email").populate("vendor", "restaurantName name").sort({ createdAt: -1 });
    
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    console.error('Error in getLiveOrders:', error);
    res.status(500).json({ message: error.message });
  }
};

// ==================== DELIVERY AGENT MANAGEMENT ====================

const getAllAgents = async (req, res) => {
  try {
    const agents = await User.find({ role: { $in: ["delivery", "deliveryPartner"] } })
      .select("-password").sort({ createdAt: -1 });
    
    const formattedAgents = agents.map(agent => ({
      _id: agent._id,
      name: agent.name,
      email: agent.email,
      phone: agent.phone || "",
      isOnline: agent.isOnline || false,
      isActive: agent.isActive !== false,
      vehicle: agent.vehicle?.type || agent.vehicle || "Bike",
      totalDeliveries: agent.totalDeliveries || 0,
      rating: agent.rating || 0,
      createdAt: agent.createdAt
    }));
    
    res.status(200).json({ success: true, agents: formattedAgents, count: formattedAgents.length });
  } catch (error) {
    console.error('Error in getAllAgents:', error);
    res.status(500).json({ success: false, message: error.message, agents: [] });
  }
};

const createAgent = async (req, res) => {
  try {
    const { name, email, password, phone, vehicle } = req.body;
    const existingAgent = await User.findOne({ email });
    if (existingAgent) return res.status(400).json({ success: false, message: "Agent with this email already exists" });
    
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const agent = await User.create({
      name, email, password: hashedPassword, phone: phone || "", role: "delivery",
      isOnline: false, isActive: true, vehicle: vehicle || { type: "Bike", number: "", model: "" },
      totalDeliveries: 0, rating: 0
    });
    
    const agentResponse = agent.toObject();
    delete agentResponse.password;
    
    res.status(201).json({ success: true, message: "Delivery agent created successfully", agent: agentResponse });
  } catch (error) {
    console.error('Error in createAgent:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateAgent = async (req, res) => {
  try {
    const { name, email, phone, vehicle } = req.body;
    const agent = await User.findById(req.params.id);
    if (!agent || (agent.role !== "delivery" && agent.role !== "deliveryPartner")) {
      return res.status(404).json({ success: false, message: "Delivery agent not found" });
    }
    
    if (name) agent.name = name;
    if (email) agent.email = email;
    if (phone) agent.phone = phone;
    if (vehicle) agent.vehicle = vehicle;
    await agent.save();
    
    res.json({ success: true, message: "Agent updated successfully", agent });
  } catch (error) {
    console.error('Error in updateAgent:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteAgent = async (req, res) => {
  try {
    const agent = await User.findById(req.params.id);
    if (!agent || (agent.role !== "delivery" && agent.role !== "deliveryPartner")) {
      return res.status(404).json({ success: false, message: "Delivery agent not found" });
    }
    await agent.deleteOne();
    res.json({ success: true, message: "Agent deleted successfully" });
  } catch (error) {
    console.error('Error in deleteAgent:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const toggleAgentStatus = async (req, res) => {
  try {
    const agent = await User.findById(req.params.id);
    if (!agent || (agent.role !== "delivery" && agent.role !== "deliveryPartner")) {
      return res.status(404).json({ success: false, message: "Delivery agent not found" });
    }
    agent.isOnline = !agent.isOnline;
    await agent.save();
    res.json({ success: true, message: `Agent is now ${agent.isOnline ? 'online' : 'offline'}`, isOnline: agent.isOnline });
  } catch (error) {
    console.error('Error in toggleAgentStatus:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const assignAgentToOrder = async (req, res) => {
  try {
    const { agentId } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    
    const agent = await User.findById(agentId);
    if (!agent || agent.role !== "deliveryPartner") return res.status(404).json({ message: "Agent not found" });
    if (!agent.isOnline) return res.status(400).json({ message: "Agent is offline" });
    
    order.deliveryAgent = agent._id;
    order.status = "out_for_delivery";
    agent.currentOrder = order._id;
    await order.save();
    await agent.save();
    res.json({ message: "Agent assigned", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAgentDeliveries = async (req, res) => {
  try {
    const orders = await Order.find({ deliveryAgent: req.params.id }).populate("user", "name").sort({ createdAt: -1 });
    res.json({ count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== PAYMENT MANAGEMENT ====================

const initiatePayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });
    
    const options = { amount: order.totalAmount * 100, currency: "INR", receipt: order._id.toString() };
    const razorpayOrder = await razorpay.orders.create(options);
    res.json({ orderId: razorpayOrder.id, amount: razorpayOrder.amount, currency: razorpayOrder.currency });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto.createHmac("sha256", process.env.RAZORPAY_SECRET).update(body).digest("hex");
    
    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid payment" });
    }
    
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });
    
    order.paymentStatus = "paid";
    order.razorpayPaymentId = razorpay_payment_id;
    order.razorpayOrderId = razorpay_order_id;
    await order.save();
    
    res.json({ message: "Payment verified successfully" });
  } catch (error) {
    console.error('Error in verifyPayment:', error);
    res.status(500).json({ message: error.message });
  }
};

const getAllPayments = async (req, res) => {
  try {
    const payments = await Order.find({ paymentStatus: { $exists: true } }).populate("user", "name").sort({ createdAt: -1 });
    res.json({ count: payments.length, payments });
  } catch (error) {
    console.error('Error in getAllPayments:', error);
    res.status(500).json({ message: error.message });
  }
};

const getPaymentById = async (req, res) => {
  try {
    const payment = await Order.findById(req.params.id).populate("user", "name");
    if (!payment) return res.status(404).json({ message: "Transaction not found" });
    res.json(payment);
  } catch (error) {
    console.error('Error in getPaymentById:', error);
    res.status(500).json({ message: error.message });
  }
};

const refundPayment = async (req, res) => {
  try {
    const payment = await Order.findById(req.params.id);
    if (!payment) return res.status(404).json({ message: "Transaction not found" });
    payment.paymentStatus = "refunded";
    payment.refundReason = req.body.reason || "Customer request";
    payment.refundedAt = new Date();
    await payment.save();
    res.json({ message: "Refund processed successfully" });
  } catch (error) {
    console.error('Error in refundPayment:', error);
    res.status(500).json({ message: error.message });
  }
};

const getPaymentSummary = async (req, res) => {
  try {
    const totalRevenue = await Order.aggregate([
      { $match: { paymentStatus: "paid", status: "delivered" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);
    
    const totalTransactions = await Order.countDocuments({ paymentStatus: { $exists: true } });
    const successfulPayments = await Order.countDocuments({ paymentStatus: "paid" });
    const refundedAmount = await Order.aggregate([
      { $match: { paymentStatus: "refunded" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);
    
    res.json({
      totalRevenue: totalRevenue[0]?.total || 0,
      totalTransactions,
      successfulPayments,
      refundedAmount: refundedAmount[0]?.total || 0,
      averageTransaction: totalTransactions > 0 ? (totalRevenue[0]?.total || 0) / totalTransactions : 0
    });
  } catch (error) {
    console.error('Error in getPaymentSummary:', error);
    res.status(500).json({ message: error.message });
  }
};

// ==================== COUPON MANAGEMENT ====================

const validateCoupon = async (req, res) => {
  try {
    const { code, amount } = req.body;
    const coupon = await Coupon.findOne({ code: code.toUpperCase() });
    if (!coupon || !coupon.isActive) return res.status(400).json({ message: "Invalid coupon" });
    if (coupon.expiresAt && coupon.expiresAt < new Date()) return res.status(400).json({ message: "Coupon expired" });
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return res.status(400).json({ message: "Coupon limit reached" });
    if (amount < coupon.minOrderAmount) return res.status(400).json({ message: `Minimum order amount is ₹${coupon.minOrderAmount}` });
    
    let discount = 0;
    if (coupon.discountType === "flat") discount = coupon.discountValue;
    else {
      discount = (amount * coupon.discountValue) / 100;
      if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
    }
    res.json({ valid: true, discount, finalAmount: amount - discount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ count: coupons.length, coupons });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json({ message: "Coupon created", coupon });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ message: "Coupon not found" });
    Object.assign(coupon, req.body);
    await coupon.save();
    res.json({ message: "Coupon updated", coupon });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ message: "Coupon not found" });
    await coupon.deleteOne();
    res.json({ message: "Coupon deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const toggleCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ message: "Coupon not found" });
    coupon.isActive = !coupon.isActive;
    await coupon.save();
    res.json({ message: "Coupon status updated", isActive: coupon.isActive });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== ANALYTICS & DASHBOARD ====================

const getOverview = async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const totalUsers = await User.countDocuments({ role: "customer" });
    const totalRestaurants = await User.countDocuments({ role: "vendor" });
    const revenueData = await Order.aggregate([{ $match: { status: "delivered" } }, { $group: { _id: null, total: { $sum: "$totalAmount" } } }]);
    const pendingOrders = await Order.countDocuments({ status: "pending" });
    const deliveredOrders = await Order.countDocuments({ status: "delivered" });
    const cancelledOrders = await Order.countDocuments({ status: "cancelled" });
    
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayRevenue = await Order.aggregate([{ $match: { status: "delivered", createdAt: { $gte: today } } }, { $group: { _id: null, total: { $sum: "$totalAmount" } } }]);
    
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    const monthRevenue = await Order.aggregate([{ $match: { status: "delivered", createdAt: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: "$totalAmount" } } }]);
    
    res.json({
      totalRevenue: revenueData[0]?.total || 0, totalOrders, totalUsers, totalRestaurants,
      pendingOrders, deliveredOrders, cancelledOrders, todayRevenue: todayRevenue[0]?.total || 0,
      monthRevenue: monthRevenue[0]?.total || 0
    });
  } catch (error) {
    console.error('Error in getOverview:', error);
    res.status(500).json({ message: error.message });
  }
};

const getRevenueAnalytics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const match = { status: "delivered" };
    if (startDate && endDate) match.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    
    const revenue = await Order.aggregate([
      { $match: match },
      { $group: { _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" }, day: { $dayOfMonth: "$createdAt" } }, totalRevenue: { $sum: "$totalAmount" } } },
      { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } }
    ]);
    res.json(revenue);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrderAnalytics = async (req, res) => {
  try {
    const stats = await Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getTopRestaurants = async (req, res) => {
  try {
    const top = await Order.aggregate([
      { $match: { status: "delivered" } },
      { $group: { _id: "$restaurant", totalOrders: { $sum: 1 }, revenue: { $sum: "$totalAmount" } } },
      { $sort: { revenue: -1 } }, { $limit: 5 },
      { $lookup: { from: "restaurants", localField: "_id", foreignField: "_id", as: "restaurant" } },
      { $unwind: { path: "$restaurant", preserveNullAndEmptyArrays: true } }
    ]);
    res.json(top);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getPeakHours = async (req, res) => {
  try {
    const data = await Order.aggregate([
      { $group: { _id: { hour: { $hour: "$createdAt" } }, totalOrders: { $sum: 1 } } },
      { $sort: { "_id.hour": 1 } }
    ]);
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== REVIEW & RATING MANAGEMENT ====================

const rateOrder = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.user.toString() !== req.user.id) return res.status(403).json({ message: "Unauthorized" });
    if (order.status !== "delivered") return res.status(400).json({ message: "You can only rate delivered orders" });
    
    const existing = await Review.findOne({ user: req.user.id, order: order._id });
    if (existing) return res.status(400).json({ message: "You already rated this order" });
    
    const review = await Review.create({
      user: req.user.id, order: order._id, vendor: order.vendor, restaurant: order.restaurant, rating, comment
    });
    res.status(201).json({ message: "Review submitted", review });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getRestaurantRatings = async (req, res) => {
  try {
    const reviews = await Review.find({ restaurant: req.params.id }).populate("user", "name").sort({ createdAt: -1 });
    const avg = await Review.aggregate([{ $match: { restaurant: new mongoose.Types.ObjectId(req.params.id) } }, { $group: { _id: null, avgRating: { $avg: "$rating" } } }]);
    res.json({ count: reviews.length, avgRating: avg[0]?.avgRating || 0, reviews });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found" });
    await review.deleteOne();
    res.json({ message: "Review removed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== SETTINGS MANAGEMENT ====================

const getSettings = async (req, res) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) settings = await Setting.create({});
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateSettings = async (req, res) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) settings = await Setting.create({});
    
    const allowedFields = ["deliveryFee", "serviceFee", "taxRate", "maxDeliveryDistance", "currency", "maintenanceMode", "supportEmail", "allowCOD", "allowOnlinePayment"];
    allowedFields.forEach(field => { if (req.body[field] !== undefined) settings[field] = req.body[field]; });
    await settings.save();
    res.json({ message: "Settings updated", settings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== CATEGORY MANAGEMENT (KEPT ONLY ONE VERSION) ====================

const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find({ vendor: { $exists: false } }).sort({ order: 1, createdAt: -1 });
    const categoriesWithCount = await Promise.all(categories.map(async (category) => ({
      ...category.toObject(),
      itemCount: await MenuItem.countDocuments({ category: category._id, isAvailable: true })
    })));
    res.json({ success: true, data: categoriesWithCount });
  } catch (error) {
    console.error('Error in getAllCategories:', error);
    res.status(500).json({ message: error.message });
  }
};

const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: "Category not found" });
    const itemCount = await MenuItem.countDocuments({ category: category._id, isAvailable: true });
    res.json({ success: true, data: { ...category.toObject(), itemCount } });
  } catch (error) {
    console.error('Error in getCategoryById:', error);
    res.status(500).json({ message: error.message });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, description, image, isActive } = req.body;
    const existingCategory = await Category.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') }, vendor: { $exists: false } });
    if (existingCategory) return res.status(400).json({ success: false, message: "Category already exists" });
    
    const category = await Category.create({ name, description, image, isActive: isActive !== undefined ? isActive : true });
    res.status(201).json({ success: true, message: "Category created successfully", data: category });
  } catch (error) {
    console.error('Error in createCategory:', error);
    res.status(500).json({ message: error.message });
  }
};

const updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });
    if (category.vendor) return res.status(403).json({ success: false, message: "Cannot update vendor-specific categories from admin" });
    
    const { name, description, isActive, order } = req.body;
    if (name && name !== category.name) {
      const existing = await Category.findOne({ name: { $regex: `^${name}$`, $options: "i" }, _id: { $ne: req.params.id }, vendor: { $exists: false } });
      if (existing) return res.status(400).json({ success: false, message: "Category with this name already exists" });
      category.name = name.trim();
    }
    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;
    if (order !== undefined) category.order = order;
    await category.save();
    res.json({ success: true, message: "Category updated successfully", data: category });
  } catch (error) {
    console.error('Error in updateCategory:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const categoryId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(categoryId)) return res.status(400).json({ success: false, message: "Invalid category ID format" });
    
    const category = await Category.findById(categoryId);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });
    
    const menuItems = await MenuItem.find({ category: categoryId });
    if (menuItems.length > 0) {
      await MenuItem.updateMany({ category: categoryId }, { $unset: { category: "" } });
    }
    await Category.findByIdAndDelete(categoryId);
    res.json({ success: true, message: `Category "${category.name}" deleted successfully. ${menuItems.length > 0 ? `${menuItems.length} items moved to Uncategorized.` : ""}` });
  } catch (error) {
    console.error('Error in deleteCategory:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const toggleCategoryStatus = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: "Category not found" });
    category.isActive = !category.isActive;
    await category.save();
    res.json({ success: true, message: `Category ${category.isActive ? 'activated' : 'deactivated'} successfully`, isActive: category.isActive });
  } catch (error) {
    console.error('Error in toggleCategoryStatus:', error);
    res.status(500).json({ message: error.message });
  }
};

// ==================== EXPORTS ====================

module.exports = {
  // User Management
  getAllUsers, getUserById, updateUser, deleteUser, blockUser, unblockUser, getUserStats, getMyProfile, updateMyProfile,
  // Restaurant Management
  getAllRestaurants, getRestaurantById, createRestaurant, updateRestaurant, deleteRestaurant, toggleRestaurantStatus,
  getRestaurantOrders, getRestaurantMenu, getPendingRestaurants, approveRestaurant, rejectRestaurant, toggleVendorStatus, deleteVendor,
  // Menu Management
  searchMenuItems, createMenuItem, updateMenuItem, deleteMenuItem, toggleAvailability,
  // Order Management
  placeOrder, getOrderById, getMyOrders, cancelOrder, getAllOrders, updateOrderStatus, getLiveOrders,
  // Delivery Agent Management
  getAllAgents, createAgent, updateAgent, deleteAgent, toggleAgentStatus, assignAgentToOrder, getAgentDeliveries,
  // Payment Management
  initiatePayment, verifyPayment, getAllPayments, getPaymentById, refundPayment, getPaymentSummary,
  // Coupon Management
  validateCoupon, getAllCoupons, createCoupon, updateCoupon, deleteCoupon, toggleCoupon,
  // Analytics & Dashboard
  getOverview, getRevenueAnalytics, getOrderAnalytics, getTopRestaurants, getPeakHours,
  // Reviews & Ratings
  rateOrder, getRestaurantRatings, deleteReview,
  // Settings
  getSettings, updateSettings,
  // Category Management
  getAllCategories, getCategoryById, createCategory, updateCategory, deleteCategory, toggleCategoryStatus
};