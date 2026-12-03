import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { corsOptions } from './config/cors';
import { env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { errorHandler } from './middleware/error-handler';

import authRoutes from './modules/auth/auth.routes';
import usersRoutes from './modules/users/users.routes';
import rolesRoutes from './modules/roles/roles.routes';
import permissionsRoutes from './modules/permissions/permissions.routes';
import categoriesRoutes from './modules/categories/categories.routes';
import productsRoutes from './modules/products/products.routes';
import customersRoutes from './modules/customers/customers.routes';
import inventoryRoutes from './modules/inventory/inventory.routes';
import warehousesRoutes from './modules/warehouses/warehouses.routes';
import ordersRoutes from './modules/orders/orders.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import activityLogsRoutes from './modules/activity-logs/activity-logs.routes';
import uploadsRoutes from './modules/uploads/uploads.routes';
import settingsRoutes from './modules/settings/settings.routes';

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  if (env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
  }

  // Local upload fallback static serving
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  // Health & OpenAPI docs
  app.get('/api/v1/health', (_req, res) => {
    res.json({ success: true, message: 'CommerceCore API is healthy', timestamp: new Date().toISOString() });
  });
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // API v1 Modules
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/roles', rolesRoutes);
  app.use('/api/v1/permissions', permissionsRoutes);
  app.use('/api/v1/categories', categoriesRoutes);
  app.use('/api/v1/products', productsRoutes);
  app.use('/api/v1/customers', customersRoutes);
  app.use('/api/v1/inventory', inventoryRoutes);
  app.use('/api/v1/warehouses', warehousesRoutes);
  app.use('/api/v1/orders', ordersRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);
  app.use('/api/v1/analytics', dashboardRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/activity-logs', activityLogsRoutes);
  app.use('/api/v1/uploads', uploadsRoutes);
  app.use('/api/v1/settings', settingsRoutes);

  app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
  });

  app.use(errorHandler);
  return app;
}
