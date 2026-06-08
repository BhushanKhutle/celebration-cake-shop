/**
 * Database Migration & Seed Script
 * Run: node src/database/seed.js
 */
const bcrypt = require('bcryptjs');

// Dynamic import to avoid circular deps
const migrate = async () => {
  const { sequelize, Role, User, Branch, Cake, Inventory, Coupon } = require('../models');

  console.log('🔄 Starting database migration...');

  // Sync all models (use { force: true } to drop and recreate in dev)
  await sequelize.sync({ alter: process.env.NODE_ENV === 'development' });
  console.log('✅ Tables synced');

  // ─── Seed Roles ────────────────────────────────────────────────────────────
  const roles = await Role.bulkCreate([
    {
      name: 'super_admin',
      permissions: ['*'],
      description: 'Full system access'
    },
    {
      name: 'admin',
      permissions: [
        'cakes:read', 'cakes:write', 'cakes:delete',
        'orders:read', 'orders:write',
        'customers:read',
        'inventory:read', 'inventory:write',
        'deliveries:read', 'deliveries:write',
        'reports:read', 'reviews:write'
      ],
      description: 'Branch admin'
    },
    {
      name: 'customer',
      permissions: ['cakes:read', 'orders:read', 'orders:write', 'profile:read', 'profile:write'],
      description: 'Regular customer'
    }
  ], { updateOnDuplicate: ['permissions', 'description'] });

  console.log('✅ Roles seeded');

  // ─── Seed Branches ─────────────────────────────────────────────────────────
  const branches = await Branch.bulkCreate([
    { name: 'Mumbai Central', address: '123 Baker St, Mumbai', city: 'Mumbai', state: 'Maharashtra', pincode: '400001', phone: '+91-22-12345678', isActive: true },
    { name: 'Delhi North', address: '456 Connaught Place, Delhi', city: 'Delhi', state: 'Delhi', pincode: '110001', phone: '+91-11-87654321', isActive: true },
    { name: 'Bangalore Koramangala', address: '789 MG Road, Bangalore', city: 'Bangalore', state: 'Karnataka', pincode: '560034', phone: '+91-80-11223344', isActive: true }
  ], { updateOnDuplicate: ['address', 'city', 'phone'] });

  console.log('✅ Branches seeded');

  // ─── Seed Users ────────────────────────────────────────────────────────────
  const superAdminRole = roles.find(r => r.name === 'super_admin');
  const adminRole = roles.find(r => r.name === 'admin');
  const customerRole = roles.find(r => r.name === 'customer');

  const hashedPass = await bcrypt.hash('Admin@1234', 12);
  const custPass = await bcrypt.hash('Customer@1234', 12);

  await User.bulkCreate([
    {
      firstName: 'Super', lastName: 'Admin',
      email: 'superadmin@cakeshop.com', password: hashedPass,
      roleId: superAdminRole.id, phone: '+91-9999999999',
      isEmailVerified: true, isActive: true
    },
    {
      firstName: 'Branch', lastName: 'Admin',
      email: 'admin@cakeshop.com', password: hashedPass,
      roleId: adminRole.id, branchId: branches[0].id, phone: '+91-8888888888',
      isEmailVerified: true, isActive: true
    },
    {
      firstName: 'Priya', lastName: 'Sharma',
      email: 'customer@cakeshop.com', password: custPass,
      roleId: customerRole.id, phone: '+91-7777777777',
      isEmailVerified: true, isActive: true
    }
  ], { updateOnDuplicate: ['password', 'isEmailVerified'] });

  console.log('✅ Users seeded');
  console.log('   📧 Super Admin: superadmin@cakeshop.com / Admin@1234');
  console.log('   📧 Admin: admin@cakeshop.com / Admin@1234');
  console.log('   📧 Customer: customer@cakeshop.com / Customer@1234');

  // ─── Seed Cakes ────────────────────────────────────────────────────────────
  const cakes = await Cake.bulkCreate([
    {
      name: 'Classic Chocolate Birthday Cake', category: 'Birthday',
      description: 'Rich, moist chocolate cake with chocolate ganache frosting. Perfect for any celebration!',
      price: 699, flavors: ['Chocolate', 'Dark Chocolate'], availableWeights: [0.5, 1, 1.5, 2],
      shapes: ['Round', 'Square', 'Heart'], themes: ['Classic', 'Floral', 'Minimal'],
      images: ['https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400'],
      isActive: true, isAvailable: true, isFeatured: true, customizable: true, tags: ['chocolate', 'birthday', 'bestseller']
    },
    {
      name: 'Vanilla Dream Wedding Cake', category: 'Wedding',
      description: 'Elegant three-tier vanilla cake with buttercream flowers. The centrepiece of your special day.',
      price: 4999, flavors: ['Vanilla', 'Strawberry', 'Lemon'],
      availableWeights: [2, 3, 5, 7, 10],
      shapes: ['Round', 'Square'], themes: ['Traditional', 'Modern', 'Rustic', 'Floral'],
      images: ['https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400'],
      isActive: true, isAvailable: true, isFeatured: true, customizable: true, tags: ['wedding', 'elegant', 'white']
    },
    {
      name: 'Red Velvet Anniversary Cake', category: 'Anniversary',
      description: 'Classic red velvet with cream cheese frosting. Romantic and irresistible.',
      price: 849, flavors: ['Red Velvet', 'Cream Cheese'],
      availableWeights: [0.5, 1, 1.5, 2],
      shapes: ['Round', 'Heart'],
      themes: ['Romantic', 'Classic'],
      images: ['https://images.unsplash.com/photo-1586985288123-2495f577dd09?w=400'],
      isActive: true, isAvailable: true, isFeatured: true, customizable: true, tags: ['red velvet', 'anniversary', 'romantic']
    },
    {
      name: 'Rainbow Unicorn Kids Cake', category: 'Kids',
      description: 'Magical rainbow layers with vanilla frosting and unicorn decorations. Kids love it!',
      price: 599, flavors: ['Vanilla', 'Strawberry', 'Blueberry'],
      availableWeights: [0.5, 1, 1.5],
      shapes: ['Round', 'Square'],
      themes: ['Unicorn', 'Rainbow', 'Princess', 'Superhero'],
      images: ['https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=400'],
      isActive: true, isAvailable: true, isFeatured: false, customizable: true, tags: ['kids', 'rainbow', 'unicorn', 'fun']
    },
    {
      name: 'Assorted Cupcakes Box (12)', category: 'Cupcakes',
      description: 'Box of 12 assorted flavour cupcakes with beautiful toppings.',
      price: 499, flavors: ['Chocolate', 'Vanilla', 'Strawberry', 'Lemon'],
      availableWeights: [1], shapes: ['Round'], themes: ['Classic', 'Floral'],
      images: ['https://images.unsplash.com/photo-1614707267537-b85aaf00c4b7?w=400'],
      isActive: true, isAvailable: true, isFeatured: false, customizable: false, tags: ['cupcakes', 'box', 'assorted']
    },
    {
      name: 'Photo Print Custom Cake', category: 'Custom',
      description: 'Get your favorite photo printed on an edible cake topper. Upload your image!',
      price: 999, flavors: ['Chocolate', 'Vanilla', 'Butterscotch', 'Mango'],
      availableWeights: [0.5, 1, 1.5, 2, 3],
      shapes: ['Round', 'Square', 'Heart', 'Number'],
      themes: ['Custom Photo', 'Cartoon', 'Monogram'],
      images: ['https://images.unsplash.com/photo-1535141192574-5d4897c12636?w=400'],
      isActive: true, isAvailable: true, isFeatured: true, customizable: true, tags: ['custom', 'photo', 'personalized']
    }
  ], { updateOnDuplicate: ['description', 'price', 'isAvailable', 'isFeatured'] });

  // Create inventory for each cake and branch
  const inventoryItems = [];
  for (const cake of cakes) {
    for (const branch of branches) {
      inventoryItems.push({
        cakeId: cake.id, branchId: branch.id,
        quantity: Math.floor(Math.random() * 20) + 5,
        minThreshold: 3
      });
    }
  }
  await Inventory.bulkCreate(inventoryItems, { updateOnDuplicate: ['quantity'] });
  console.log('✅ Cakes and inventory seeded');

  // ─── Seed Coupons ──────────────────────────────────────────────────────────
  await Coupon.bulkCreate([
    {
      code: 'CAKE10', type: 'percentage', value: 10, maxDiscount: 200,
      minOrderAmount: 500, usageLimit: 1000, isActive: true,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      description: '10% off on orders above ₹500'
    },
    {
      code: 'SWEET50', type: 'flat', value: 50,
      minOrderAmount: 300, usageLimit: 500, isActive: true,
      expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      description: '₹50 flat off'
    },
    {
      code: 'NEWUSER', type: 'percentage', value: 15, maxDiscount: 300,
      minOrderAmount: 0, usageLimit: 200, isActive: true,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      description: '15% off for new users'
    }
  ], { updateOnDuplicate: ['isActive', 'expiresAt'] });

  console.log('✅ Coupons seeded');
  console.log('\n🎂 Database seeded successfully!');
};

migrate().catch(err => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
