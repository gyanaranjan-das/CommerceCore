export const MODULES = [
  { num: '01', title: 'Products', desc: 'Manage product information, SKUs, categories, images, pricing, and variants.' },
  { num: '02', title: 'Categories', desc: 'Organize your product catalog through structured parent-child categories.' },
  { num: '03', title: 'Inventory', desc: 'Track stock, reservations, warehouse quantities, adjustments, and movements.' },
  { num: '04', title: 'Orders', desc: 'Create and manage orders through a controlled operational lifecycle.' },
  { num: '05', title: 'Customers', desc: 'Maintain customer profiles, addresses, and historical order activity.' },
  { num: '06', title: 'Analytics', desc: 'Understand sales, orders, customers, and inventory performance.' },
  { num: '07', title: 'Team & Access', desc: 'Manage internal users, roles, and permissions.' },
  { num: '08', title: 'Notifications & Activity', desc: 'Stay informed about important operational changes and maintain activity records.' },
];

export const WORKFLOW_STEPS = [
  {
    step: '01',
    domain: 'Product Management',
    title: 'Create Product & Variants',
    desc: 'Define SKU, pricing, category, and variant attributes in the catalog.',
  },
  {
    step: '02',
    domain: 'Inventory Management',
    title: 'Assign Warehouse & Stock',
    desc: 'Initialize quantity on hand and reorder thresholds per warehouse.',
  },
  {
    step: '03',
    domain: 'Order Management',
    title: 'Create Customer Order',
    desc: 'Select customer, add items, and compute authoritative totals on the server.',
  },
  {
    step: '04',
    domain: 'Inventory Reservation',
    title: 'Reserve Available Stock',
    desc: 'Atomically lock stock inside a PostgreSQL transaction to prevent overselling.',
  },
  {
    step: '05',
    domain: 'Fulfillment',
    title: 'Deduct Physical Inventory',
    desc: 'Convert reservations into physical SALE deductions when shipped.',
  },
  {
    step: '06',
    domain: 'Dashboard & Analytics',
    title: 'Updated Business Insights',
    desc: 'Revenue, stock valuation, and activity logs reflect committed records.',
  },
];

export const BENEFITS = [
  {
    title: 'Centralized Management',
    desc: 'Keep products, customers, inventory, and orders accessible from one workspace.',
  },
  {
    title: 'Connected Workflows',
    desc: 'Connect order processing with inventory reservations and fulfillment.',
  },
  {
    title: 'Controlled Access',
    desc: 'Give team members access according to their roles and responsibilities.',
  },
  {
    title: 'Operational Traceability',
    desc: 'Maintain records of important business changes and stock movements.',
  },
  {
    title: 'Actionable Visibility',
    desc: 'Understand business activity through structured dashboards and analytics.',
  },
  {
    title: 'Scalable Architecture',
    desc: 'Use a modular platform designed to support growing operational complexity.',
  },
];

export const FAQS = [
  {
    q: 'What is CommerceCore?',
    a: 'CommerceCore is an e-commerce operations management platform for managing products, inventory, orders, customers, and business insights through one centralized workspace.',
  },
  {
    q: 'Is CommerceCore an online store builder?',
    a: 'No. CommerceCore is designed for internal business operations. It helps teams manage their catalog, stock, customers, and orders rather than providing a public storefront.',
  },
  {
    q: 'Can I manage multiple warehouses?',
    a: 'The platform is designed to support warehouse-based inventory management, including stock visibility, adjustments, and transfers between warehouses.',
  },
  {
    q: 'Does CommerceCore support inventory tracking?',
    a: 'Yes. It tracks quantities on hand, reserved quantities, available stock, stock movements, and reorder levels.',
  },
  {
    q: 'Can multiple team members use the platform?',
    a: 'Yes. The platform includes user management and role-based permissions for controlling access to different operations.',
  },
  {
    q: 'Does CommerceCore support online payment processing?',
    a: "Online payment gateway integration is outside the initial implementation scope. Payment status can be managed through the application's internal order records.",
  },
  {
    q: 'Can I view business analytics?',
    a: 'Yes. The analytics module provides operational insights covering sales, orders, customers, and inventory.',
  },
  {
    q: 'How can I access CommerceCore?',
    a: 'Visitors can use the Get Started action to sign in or register an account and explore the CommerceCore operations workspace.',
  },
];
