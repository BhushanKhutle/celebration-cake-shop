const bcrypt = require("bcryptjs");
const { sequelize } = require("./src/config/database");
require("./src/models/index");
const seed = async () => {
  const User = sequelize.models.User;
  const Role = sequelize.models.Role;
  const Branch = sequelize.models.Branch;
  const Cake = sequelize.models.Cake;
  const Inventory = sequelize.models.Inventory;
  const Coupon = sequelize.models.Coupon;
  const hash = await bcrypt.hash("Admin@1234", 12);
  const custHash = await bcrypt.hash("Customer@1234", 12);
  const roles = await Role.findAll();
  const roleMap = {};
  roles.forEach(r => { roleMap[r.name] = r.id; });
  const branches = await Branch.findAll();
  const firstBranch = branches[0];
  await User.bulkCreate([
    { id: "00000000-0000-0000-0000-000000000001", firstName: "Super", lastName: "Admin", email: "superadmin@cakeshop.com", phone: "+919999999999", passwordHash: hash, roleId: roleMap["super_admin"], isActive: true, isEmailVerified: true, preferences: {}, address: {} },
    { id: "00000000-0000-0000-0000-000000000002", firstName: "Branch", lastName: "Admin", email: "admin@cakeshop.com", phone: "+918888888888", passwordHash: hash, roleId: roleMap["admin"], branchId: firstBranch ? firstBranch.id : null, isActive: true, isEmailVerified: true, preferences: {}, address: {} },
    { id: "00000000-0000-0000-0000-000000000003", firstName: "Priya", lastName: "Sharma", email: "customer@cakeshop.com", phone: "+917777777777", passwordHash: custHash, roleId: roleMap["customer"], isActive: true, isEmailVerified: true, preferences: {}, address: {} },
  ], { ignoreDuplicates: true });
  console.log("Users seeded");
  const cakes = await Cake.bulkCreate([
    { name: "Classic Birthday Cake", description: "Vanilla sponge", price: 599, category: "birthday", featured: true, isAvailable: true },
    { name: "Chocolate Dream", description: "Rich chocolate ganache", price: 799, category: "birthday", featured: true, isAvailable: true },
    { name: "Wedding Elegance", description: "Three-tier fondant", price: 4999, category: "wedding", featured: true, isAvailable: true },
    { name: "Anniversary Special", description: "Red velvet cake", price: 1299, category: "anniversary", featured: false, isAvailable: true },
    { name: "Kids Rainbow Cake", description: "Rainbow layered cake", price: 899, category: "kids", featured: true, isAvailable: true },
    { name: "Mini Cupcakes", description: "Assorted cupcakes", price: 449, category: "cupcakes", featured: false, isAvailable: true },
  ], { ignoreDuplicates: true });
  console.log("Cakes seeded");
  const rows = [];
  for (const b of branches) for (const c of cakes) rows.push({ cakeId: c.id, branchId: b.id, quantity: 20, minStock: 5, maxStock: 50 });
  await Inventory.bulkCreate(rows, { ignoreDuplicates: true });
  console.log("Inventory seeded");
  await Coupon.bulkCreate([
    { code: "CAKE10", type: "percentage", value: 10, minOrderAmount: 500, maxUses: 100, isActive: true, expiresAt: new Date("2027-12-31") },
    { code: "SWEET50", type: "flat", value: 50, minOrderAmount: 300, maxUses: 200, isActive: true, expiresAt: new Date("2027-12-31") },
    { code: "NEWUSER", type: "percentage", value: 15, minOrderAmount: 400, maxUses: 500, isActive: true, expiresAt: new Date("2027-12-31") },
  ], { ignoreDuplicates: true });
  console.log("Coupons seeded");
  await sequelize.close();
  console.log("Done");
};
seed().catch(e => { console.error("FAILED:", e.message); process.exit(1); });
