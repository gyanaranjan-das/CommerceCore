import { PrismaClient, ProductStatus, UserStatus, TransactionType, AddressType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const PERMISSION_DEFS = [
  { name: 'View Dashboard', slug: 'dashboard.read', module: 'dashboard' },
  { name: 'View Products', slug: 'products.read', module: 'products' },
  { name: 'Create Products', slug: 'products.create', module: 'products' },
  { name: 'Update Products', slug: 'products.update', module: 'products' },
  { name: 'Archive Products', slug: 'products.delete', module: 'products' },
  { name: 'View Categories', slug: 'categories.read', module: 'categories' },
  { name: 'Create Categories', slug: 'categories.create', module: 'categories' },
  { name: 'Update Categories', slug: 'categories.update', module: 'categories' },
  { name: 'Archive Categories', slug: 'categories.delete', module: 'categories' },
  { name: 'View Inventory', slug: 'inventory.read', module: 'inventory' },
  { name: 'Adjust Inventory', slug: 'inventory.adjust', module: 'inventory' },
  { name: 'Transfer Inventory', slug: 'inventory.transfer', module: 'inventory' },
  { name: 'View Orders', slug: 'orders.read', module: 'orders' },
  { name: 'Create Orders', slug: 'orders.create', module: 'orders' },
  { name: 'Update Orders', slug: 'orders.update', module: 'orders' },
  { name: 'Cancel Orders', slug: 'orders.cancel', module: 'orders' },
  { name: 'View Customers', slug: 'customers.read', module: 'customers' },
  { name: 'Create Customers', slug: 'customers.create', module: 'customers' },
  { name: 'Update Customers', slug: 'customers.update', module: 'customers' },
  { name: 'View Users', slug: 'users.read', module: 'users' },
  { name: 'Create Users', slug: 'users.create', module: 'users' },
  { name: 'Update Users', slug: 'users.update', module: 'users' },
  { name: 'Deactivate Users', slug: 'users.delete', module: 'users' },
  { name: 'View Roles', slug: 'roles.read', module: 'roles' },
  { name: 'Manage Roles', slug: 'roles.manage', module: 'roles' },
  { name: 'View Activity Logs', slug: 'activity-logs.read', module: 'activity-logs' },
  { name: 'View Settings', slug: 'settings.read', module: 'settings' },
  { name: 'Update Settings', slug: 'settings.update', module: 'settings' },
  { name: 'Upload Media', slug: 'uploads.create', module: 'uploads' },
];

async function main() {
  console.log('Seeding CommerceCore database...');

  // 1. Permissions
  for (const perm of PERMISSION_DEFS) {
    await prisma.permission.upsert({
      where: { slug: perm.slug },
      update: { name: perm.name, module: perm.module },
      create: perm,
    });
  }
  const allPerms = await prisma.permission.findMany();
  const permBySlug = new Map(allPerms.map((p) => [p.slug, p.id]));

  // 2. Roles
  const roleDefinitions = [
    {
      name: 'Super Admin',
      slug: 'super-admin',
      description: 'Complete system access',
      isSystem: true,
      perms: allPerms.map((p) => p.slug),
    },
    {
      name: 'Admin',
      slug: 'admin',
      description: 'Administrative operations',
      isSystem: true,
      perms: allPerms.map((p) => p.slug),
    },
    {
      name: 'Manager',
      slug: 'manager',
      description: 'Products, inventory, orders, and analytics',
      isSystem: true,
      perms: [
        'dashboard.read',
        'products.read',
        'products.create',
        'products.update',
        'products.delete',
        'categories.read',
        'categories.create',
        'categories.update',
        'inventory.read',
        'inventory.adjust',
        'inventory.transfer',
        'orders.read',
        'orders.create',
        'orders.update',
        'orders.cancel',
        'customers.read',
        'customers.create',
        'customers.update',
        'activity-logs.read',
        'uploads.create',
      ],
    },
    {
      name: 'Staff',
      slug: 'staff',
      description: 'Assigned operational permissions for order processing',
      isSystem: true,
      perms: [
        'dashboard.read',
        'products.read',
        'categories.read',
        'inventory.read',
        'orders.read',
        'orders.create',
        'orders.update',
        'customers.read',
        'customers.create',
      ],
    },
  ];

  const roleMap = new Map<string, string>();
  for (const r of roleDefinitions) {
    const role = await prisma.role.upsert({
      where: { slug: r.slug },
      update: { name: r.name, description: r.description, isSystem: r.isSystem },
      create: { name: r.name, slug: r.slug, description: r.description, isSystem: r.isSystem },
    });
    roleMap.set(r.slug, role.id);

    for (const slug of r.perms) {
      const permId = permBySlug.get(slug);
      if (permId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
          update: {},
          create: { roleId: role.id, permissionId: permId },
        });
      }
    }
  }

  // 3. Default Users
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const usersToSeed = [
    {
      firstName: 'System',
      lastName: 'Admin',
      email: 'admin@commercecore.dev',
      roleSlug: 'super-admin',
    },
    {
      firstName: 'Maya',
      lastName: 'Manager',
      email: 'manager@commercecore.dev',
      roleSlug: 'manager',
    },
    {
      firstName: 'Sam',
      lastName: 'Staff',
      email: 'staff@commercecore.dev',
      roleSlug: 'staff',
    },
  ];

  let adminUserId = '';
  for (const u of usersToSeed) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        passwordHash,
        status: UserStatus.ACTIVE,
        emailVerifiedAt: new Date(),
      },
    });
    if (u.roleSlug === 'super-admin') {
      adminUserId = user.id;
    }
    const roleId = roleMap.get(u.roleSlug);
    if (roleId) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId } },
        update: {},
        create: { userId: user.id, roleId },
      });
    }
  }

  // 4. Default Warehouse
  const warehouse = await prisma.warehouse.upsert({
    where: { code: 'WH-MAIN' },
    update: {},
    create: {
      name: 'Main Fulfillment Center',
      code: 'WH-MAIN',
      address: '100 Commerce Way, Suite 400',
      isActive: true,
    },
  });

  // 5. Categories & Sample Products
  const electronics = await prisma.category.upsert({
    where: { slug: 'electronics' },
    update: {},
    create: {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Consumer electronics and audio devices',
    },
  });

  const accessories = await prisma.category.upsert({
    where: { slug: 'accessories' },
    update: {},
    create: {
      name: 'Accessories',
      slug: 'accessories',
      description: 'Cables, chargers, and desk accessories',
    },
  });

  const sampleProducts = [
    {
      name: 'Wireless Headphones',
      slug: 'wireless-headphones',
      sku: 'WH-1001',
      categoryId: electronics.id,
      basePrice: '2499.00',
      costPrice: '1500.00',
      initialStock: 120,
      reorderLevel: 15,
    },
    {
      name: 'Mechanical Keyboard',
      slug: 'mechanical-keyboard',
      sku: 'MK-2001',
      categoryId: electronics.id,
      basePrice: '4299.00',
      costPrice: '2600.00',
      initialStock: 8,
      reorderLevel: 10,
    },
    {
      name: 'USB-C Braided Cable',
      slug: 'usb-c-braided-cable',
      sku: 'AC-3001',
      categoryId: accessories.id,
      basePrice: '499.00',
      costPrice: '180.00',
      initialStock: 250,
      reorderLevel: 25,
    },
  ];

  for (const p of sampleProducts) {
    const existing = await prisma.product.findUnique({ where: { sku: p.sku } });
    if (!existing) {
      const product = await prisma.product.create({
        data: {
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          categoryId: p.categoryId,
          basePrice: p.basePrice,
          costPrice: p.costPrice,
          status: ProductStatus.ACTIVE,
        },
      });
      const inv = await prisma.inventory.create({
        data: {
          productId: product.id,
          warehouseId: warehouse.id,
          quantityOnHand: p.initialStock,
          quantityReserved: 0,
          reorderLevel: p.reorderLevel,
        },
      });
      await prisma.inventoryTransaction.create({
        data: {
          inventoryId: inv.id,
          type: TransactionType.STOCK_IN,
          quantity: p.initialStock,
          previousQuantity: 0,
          newQuantity: p.initialStock,
          reason: 'Initial seed stock',
          referenceType: 'SEED',
          performedBy: adminUserId,
        },
      });
    }
  }

  // 6. Sample Customer
  const existingCustomer = await prisma.customer.findFirst({
    where: { email: 'arjun.mehta@example.com' },
  });
  if (!existingCustomer) {
    await prisma.customer.create({
      data: {
        firstName: 'Arjun',
        lastName: 'Mehta',
        email: 'arjun.mehta@example.com',
        phone: '+91-9876543210',
        addresses: {
          create: {
            addressLine1: '42 MG Road',
            city: 'Bengaluru',
            state: 'Karnataka',
            postalCode: '560001',
            country: 'India',
            addressType: AddressType.SHIPPING,
            isDefault: true,
          },
        },
      },
    });
  }

  // 7. System Settings
  const defaultSettings = [
    { key: 'business.name', value: 'CommerceCore Operations' },
    { key: 'business.currency', value: 'INR' },
    { key: 'business.timezone', value: 'Asia/Kolkata' },
    { key: 'inventory.default_reorder_level', value: 10 },
    { key: 'orders.default_status', value: 'PENDING' },
    { key: 'orders.invoice_prefix', value: 'INV' },
    { key: 'notifications.low_stock_enabled', value: true },
    { key: 'notifications.email_enabled', value: false },
  ];

  for (const s of defaultSettings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: {},
      create: { key: s.key, value: s.value as any, updatedBy: adminUserId },
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
