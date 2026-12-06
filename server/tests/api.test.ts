import request from 'supertest';
import { describe, it, expect, beforeAll } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/database/prisma';

const app = createApp();

let dbAvailable = false;

beforeAll(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbAvailable = true;
  } catch {
    dbAvailable = false;
  }
});

describe('CommerceCore API v1 - Core & Health', () => {
  it('GET /api/v1/health returns 200 OK', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/v1/products without token returns 401', async () => {
    const res = await request(app).get('/api/v1/products');
    expect(res.status).toBe(401);
  });
});

describe('CommerceCore API v1 - RBAC, Inventory & Transactional Orders (requires PostgreSQL)', () => {
  it('enforces RBAC, atomic stock reservation, concurrent oversell prevention, price snapshot, and single cancellation', async () => {
    if (!dbAvailable) {
      console.warn('Skipping DB integration test: PostgreSQL not reachable at DATABASE_URL');
      return;
    }

    // 1. Login as Admin and Staff (seeded)
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@commercecore.dev', password: 'Password123!' });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.data.accessToken;

    const staffLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'staff@commercecore.dev', password: 'Password123!' });
    expect(staffLogin.status).toBe(200);
    const staffToken = staffLogin.body.data.accessToken;

    // 2. Staff cannot delete products or create roles (403 Forbidden)
    const staffRoleAttempt = await request(app)
      .post('/api/v1/roles')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ name: 'Hacker', slug: 'hacker' });
    expect(staffRoleAttempt.status).toBe(403);

    // 3. Create Category & Product with stock = 1
    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Test Cat ${Date.now()}` });
    expect(catRes.status).toBe(201);

    const sku = `TEST-${Date.now()}`;
    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Limited Edition Speaker',
        sku,
        categoryId: catRes.body.data.id,
        basePrice: 1500,
        status: 'ACTIVE',
        initialStock: 1,
      });
    expect(prodRes.status).toBe(201);
    const productId = prodRes.body.data.id;

    // 4. Create Customer
    const custRes = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ firstName: 'Test', lastName: 'Buyer', email: `buyer-${Date.now()}@example.com` });
    expect(custRes.status).toBe(201);
    const customerId = custRes.body.data.id;

    // 5. Concurrent order race for the last 1 unit
    const [o1, o2] = await Promise.all([
      request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ customerId, items: [{ productId, quantity: 1 }] }),
      request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ customerId, items: [{ productId, quantity: 1 }] }),
    ]);

    const statuses = [o1.status, o2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const winningOrder = o1.status === 201 ? o1.body.data : o2.body.data;

    // 6. Price mutation after order must not change snapshot
    await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ basePrice: 2999 });

    const orderDetail = await request(app)
      .get(`/api/v1/orders/${winningOrder.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(Number(orderDetail.body.data.items[0].unitPrice)).toBe(1500);

    // 7. Cancel order once -> succeeds; second cancel -> 409
    const cancel1 = await request(app)
      .post(`/api/v1/orders/${winningOrder.id}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Customer changed mind' });
    expect(cancel1.status).toBe(200);

    const cancel2 = await request(app)
      .post(`/api/v1/orders/${winningOrder.id}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Duplicate cancel' });
    expect(cancel2.status).toBe(409);
  }, 60000);
});
