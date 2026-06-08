/**
 * Complete Database Schema for Celebration Cake Shop
 * Using Sequelize ORM with PostgreSQL
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// ─── ROLES ────────────────────────────────────────────────────────────────────
const Role = sequelize.define('Role', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.ENUM('customer', 'admin', 'super_admin', 'delivery_staff'), unique: true, allowNull: false },
  permissions: { type: DataTypes.JSONB, defaultValue: {} },
  description: { type: DataTypes.STRING(255) },
}, { tableName: 'roles', timestamps: true });

// ─── BRANCHES ─────────────────────────────────────────────────────────────────
const Branch = sequelize.define('Branch', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  address: { type: DataTypes.TEXT, allowNull: false },
  city: { type: DataTypes.STRING(100), allowNull: false },
  state: { type: DataTypes.STRING(100) },
  pincode: { type: DataTypes.STRING(20) },
  phone: { type: DataTypes.STRING(20) },
  email: { type: DataTypes.STRING(150) },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  latitude: { type: DataTypes.DECIMAL(10, 8) },
  longitude: { type: DataTypes.DECIMAL(11, 8) },
  openingTime: { type: DataTypes.TIME },
  closingTime: { type: DataTypes.TIME },
}, { tableName: 'branches', timestamps: true });

// ─── USERS ────────────────────────────────────────────────────────────────────
const User = sequelize.define('User', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  firstName: { type: DataTypes.STRING(100), allowNull: false },
  lastName: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(200), unique: true, allowNull: false },
  phone: { type: DataTypes.STRING(20), unique: true },
  passwordHash: { type: DataTypes.STRING(255), allowNull: false },
  roleId: { type: DataTypes.INTEGER, references: { model: 'roles', key: 'id' } },
  branchId: { type: DataTypes.UUID, references: { model: 'branches', key: 'id' } },
  avatarUrl: { type: DataTypes.STRING(500) },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  isEmailVerified: { type: DataTypes.BOOLEAN, defaultValue: false },
  isPhoneVerified: { type: DataTypes.BOOLEAN, defaultValue: false },
  lastLoginAt: { type: DataTypes.DATE },
  preferences: { type: DataTypes.JSONB, defaultValue: {} },
  address: { type: DataTypes.JSONB, defaultValue: {} },
  refreshToken: { type: DataTypes.TEXT },
  passwordResetToken: { type: DataTypes.STRING(255) },
  passwordResetExpires: { type: DataTypes.DATE },
  emailVerificationToken: { type: DataTypes.STRING(255) },
}, { tableName: 'users', timestamps: true });

// ─── CAKES ────────────────────────────────────────────────────────────────────
const Cake = sequelize.define('Cake', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING(200), allowNull: false },
  slug: { type: DataTypes.STRING(250), unique: true },
  description: { type: DataTypes.TEXT },
  category: {
    type: DataTypes.ENUM('birthday', 'wedding', 'anniversary', 'kids', 'custom', 'cupcakes'),
    allowNull: false,
  },
  basePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  images: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  thumbnailUrl: { type: DataTypes.STRING(500) },
  availableFlavors: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  availableWeights: { type: DataTypes.ARRAY(DataTypes.DECIMAL), defaultValue: [] },
  availableShapes: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  availableThemes: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  pricePerKg: { type: DataTypes.DECIMAL(10, 2) },
  isCustomizable: { type: DataTypes.BOOLEAN, defaultValue: true },
  isPhotoUploadAllowed: { type: DataTypes.BOOLEAN, defaultValue: false },
  isMessageAllowed: { type: DataTypes.BOOLEAN, defaultValue: true },
  preparationTime: { type: DataTypes.INTEGER, comment: 'in hours' },
  isAvailable: { type: DataTypes.BOOLEAN, defaultValue: true },
  isFeatured: { type: DataTypes.BOOLEAN, defaultValue: false },
  tags: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  nutritionInfo: { type: DataTypes.JSONB, defaultValue: {} },
  allergens: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  rating: { type: DataTypes.DECIMAL(3, 2), defaultValue: 0 },
  reviewCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  branchId: { type: DataTypes.UUID, references: { model: 'branches', key: 'id' } },
}, { tableName: 'cakes', timestamps: true });

// ─── INVENTORY ────────────────────────────────────────────────────────────────
const Inventory = sequelize.define('Inventory', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  cakeId: { type: DataTypes.UUID, references: { model: 'cakes', key: 'id' } },
  branchId: { type: DataTypes.UUID, references: { model: 'branches', key: 'id' } },
  quantity: { type: DataTypes.INTEGER, defaultValue: 0 },
  reservedQuantity: { type: DataTypes.INTEGER, defaultValue: 0 },
  minThreshold: { type: DataTypes.INTEGER, defaultValue: 5 },
  lastRestockedAt: { type: DataTypes.DATE },
}, { tableName: 'inventory', timestamps: true });

// ─── COUPONS ──────────────────────────────────────────────────────────────────
const Coupon = sequelize.define('Coupon', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  code: { type: DataTypes.STRING(50), unique: true, allowNull: false },
  type: { type: DataTypes.ENUM('percentage', 'flat', 'free_delivery'), allowNull: false },
  value: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  minOrderAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  maxDiscount: { type: DataTypes.DECIMAL(10, 2) },
  usageLimit: { type: DataTypes.INTEGER },
  usedCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  perUserLimit: { type: DataTypes.INTEGER, defaultValue: 1 },
  validFrom: { type: DataTypes.DATE, allowNull: false },
  validUntil: { type: DataTypes.DATE, allowNull: false },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  applicableCategories: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
}, { tableName: 'coupons', timestamps: true });

// ─── ORDERS ───────────────────────────────────────────────────────────────────
const Order = sequelize.define('Order', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  orderNumber: { type: DataTypes.STRING(20), unique: true, allowNull: false },
  userId: { type: DataTypes.UUID, references: { model: 'users', key: 'id' } },
  branchId: { type: DataTypes.UUID, references: { model: 'branches', key: 'id' } },
  couponId: { type: DataTypes.UUID, references: { model: 'coupons', key: 'id' } },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'preparing', 'baking', 'ready', 'out_for_delivery', 'delivered', 'cancelled', 'refunded'),
    defaultValue: 'pending',
  },
  subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  discountAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  deliveryFee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  taxAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  totalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  deliveryAddress: { type: DataTypes.JSONB, allowNull: false },
  deliveryDate: { type: DataTypes.DATEONLY, allowNull: false },
  deliveryTimeSlot: { type: DataTypes.STRING(50) },
  specialInstructions: { type: DataTypes.TEXT },
  isGift: { type: DataTypes.BOOLEAN, defaultValue: false },
  giftMessage: { type: DataTypes.TEXT },
  estimatedDeliveryAt: { type: DataTypes.DATE },
  deliveredAt: { type: DataTypes.DATE },
  cancelledAt: { type: DataTypes.DATE },
  cancelReason: { type: DataTypes.TEXT },
  invoiceUrl: { type: DataTypes.STRING(500) },
  trackingToken: { type: DataTypes.STRING(100) },
}, { tableName: 'orders', timestamps: true });

// ─── ORDER ITEMS ──────────────────────────────────────────────────────────────
const OrderItem = sequelize.define('OrderItem', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  orderId: { type: DataTypes.UUID, references: { model: 'orders', key: 'id' } },
  cakeId: { type: DataTypes.UUID, references: { model: 'cakes', key: 'id' } },
  quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  totalPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  customization: {
    type: DataTypes.JSONB,
    defaultValue: {},
    comment: 'flavor, weight, message, shape, theme, photoUrl',
  },
  cakeSnapshot: { type: DataTypes.JSONB, comment: 'cake details at time of order' },
}, { tableName: 'order_items', timestamps: true });

// ─── PAYMENTS ─────────────────────────────────────────────────────────────────
const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  orderId: { type: DataTypes.UUID, references: { model: 'orders', key: 'id' } },
  userId: { type: DataTypes.UUID, references: { model: 'users', key: 'id' } },
  amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  currency: { type: DataTypes.STRING(10), defaultValue: 'INR' },
  method: { type: DataTypes.ENUM('card', 'upi', 'netbanking', 'wallet', 'cod', 'stripe') },
  status: { type: DataTypes.ENUM('pending', 'processing', 'completed', 'failed', 'refunded', 'partial_refund'), defaultValue: 'pending' },
  gatewayTransactionId: { type: DataTypes.STRING(255) },
  gatewayResponse: { type: DataTypes.JSONB },
  refundAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  refundedAt: { type: DataTypes.DATE },
  paidAt: { type: DataTypes.DATE },
}, { tableName: 'payments', timestamps: true });

// ─── DELIVERIES ───────────────────────────────────────────────────────────────
const Delivery = sequelize.define('Delivery', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  orderId: { type: DataTypes.UUID, references: { model: 'orders', key: 'id' } },
  assignedStaffId: { type: DataTypes.UUID, references: { model: 'users', key: 'id' } },
  status: {
    type: DataTypes.ENUM('unassigned', 'assigned', 'picked_up', 'in_transit', 'delivered', 'failed'),
    defaultValue: 'unassigned',
  },
  scheduledAt: { type: DataTypes.DATE },
  pickedUpAt: { type: DataTypes.DATE },
  deliveredAt: { type: DataTypes.DATE },
  currentLatitude: { type: DataTypes.DECIMAL(10, 8) },
  currentLongitude: { type: DataTypes.DECIMAL(11, 8) },
  trackingHistory: { type: DataTypes.ARRAY(DataTypes.JSONB), defaultValue: [] },
  notes: { type: DataTypes.TEXT },
  signature: { type: DataTypes.STRING(500) },
  proofPhotoUrl: { type: DataTypes.STRING(500) },
}, { tableName: 'deliveries', timestamps: true });

// ─── REVIEWS ──────────────────────────────────────────────────────────────────
const Review = sequelize.define('Review', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, references: { model: 'users', key: 'id' } },
  cakeId: { type: DataTypes.UUID, references: { model: 'cakes', key: 'id' } },
  orderId: { type: DataTypes.UUID, references: { model: 'orders', key: 'id' } },
  rating: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 5 } },
  title: { type: DataTypes.STRING(200) },
  body: { type: DataTypes.TEXT },
  images: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  isVerifiedPurchase: { type: DataTypes.BOOLEAN, defaultValue: false },
  isApproved: { type: DataTypes.BOOLEAN, defaultValue: false },
  helpfulVotes: { type: DataTypes.INTEGER, defaultValue: 0 },
  adminResponse: { type: DataTypes.TEXT },
  adminResponseAt: { type: DataTypes.DATE },
}, { tableName: 'reviews', timestamps: true });

// ─── WISHLIST ─────────────────────────────────────────────────────────────────
const Wishlist = sequelize.define('Wishlist', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, references: { model: 'users', key: 'id' } },
  cakeId: { type: DataTypes.UUID, references: { model: 'cakes', key: 'id' } },
}, { tableName: 'wishlists', timestamps: true });

// ─── AUDIT LOGS ───────────────────────────────────────────────────────────────
const AuditLog = sequelize.define('AuditLog', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, references: { model: 'users', key: 'id' } },
  action: { type: DataTypes.STRING(100), allowNull: false },
  resource: { type: DataTypes.STRING(100) },
  resourceId: { type: DataTypes.STRING(255) },
  oldValues: { type: DataTypes.JSONB },
  newValues: { type: DataTypes.JSONB },
  ipAddress: { type: DataTypes.INET },
  userAgent: { type: DataTypes.TEXT },
  requestId: { type: DataTypes.UUID },
  metadata: { type: DataTypes.JSONB, defaultValue: {} },
}, { tableName: 'audit_logs', timestamps: true, updatedAt: false });

// ─── ASSOCIATIONS ─────────────────────────────────────────────────────────────
User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });
Role.hasMany(User, { foreignKey: 'roleId' });

User.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });
Branch.hasMany(User, { foreignKey: 'branchId' });

Cake.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });
Branch.hasMany(Cake, { foreignKey: 'branchId' });

Inventory.belongsTo(Cake, { foreignKey: 'cakeId', as: 'cake' });
Inventory.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });
Cake.hasMany(Inventory, { foreignKey: 'cakeId', as: 'inventory' });

Order.belongsTo(User, { foreignKey: 'userId', as: 'customer' });
Order.belongsTo(Branch, { foreignKey: 'branchId', as: 'branch' });
Order.belongsTo(Coupon, { foreignKey: 'couponId', as: 'coupon' });
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
Order.hasOne(Payment, { foreignKey: 'orderId', as: 'payment' });
Order.hasOne(Delivery, { foreignKey: 'orderId', as: 'delivery' });
User.hasMany(Order, { foreignKey: 'userId', as: 'orders' });

OrderItem.belongsTo(Order, { foreignKey: 'orderId' });
OrderItem.belongsTo(Cake, { foreignKey: 'cakeId', as: 'cake' });

Payment.belongsTo(Order, { foreignKey: 'orderId' });
Payment.belongsTo(User, { foreignKey: 'userId' });

Delivery.belongsTo(Order, { foreignKey: 'orderId' });
Delivery.belongsTo(User, { foreignKey: 'assignedStaffId', as: 'staff' });

Review.belongsTo(User, { foreignKey: 'userId', as: 'author' });
Review.belongsTo(Cake, { foreignKey: 'cakeId', as: 'cake' });
Review.belongsTo(Order, { foreignKey: 'orderId' });
Cake.hasMany(Review, { foreignKey: 'cakeId', as: 'reviews' });

Wishlist.belongsTo(User, { foreignKey: 'userId' });
Wishlist.belongsTo(Cake, { foreignKey: 'cakeId', as: 'cake' });
User.hasMany(Wishlist, { foreignKey: 'userId', as: 'wishlist' });

AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = {
  Role, Branch, User, Cake, Inventory, Coupon,
  Order, OrderItem, Payment, Delivery, Review, Wishlist, AuditLog,
};
