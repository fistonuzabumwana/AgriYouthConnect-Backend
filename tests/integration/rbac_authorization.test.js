const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/config/database');

describe('AgriYouthConnectAI RBAC and Authentication Lifecycle', () => {
  let farmerToken = '';
  let expertToken = '';
  let adminToken = '';

  const farmerPhone = `+250788${Math.floor(100000 + Math.random() * 900000)}`;
  const expertPhone = `+250788${Math.floor(100000 + Math.random() * 900000)}`;
  const adminPhone = `+250788${Math.floor(100000 + Math.random() * 900000)}`;

  afterAll(async () => {
    // Terminate DB pool
    await db.pool.end();
  });

  describe('1. Registration and Role Mapping Validation', () => {
    
    test('Should block registration requesting an unsupported role', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Super Hacky',
          phone_number: `+250788${Math.floor(100000 + Math.random() * 900000)}`,
          password: 'password123',
          role: 'SUPER_USER' // Invalid
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid role');
    });

    test('Should register a FARMER actor and generate standard token', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Habimana Farmer',
          phone_number: farmerPhone,
          password: 'farmerPassword',
          role: 'FARMER',
          district: 'Musanze',
          sector: 'Kinigi',
          farmSize: 1.5
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('token');
      expect(response.body.profile.role).toBe('FARMER');
      farmerToken = response.body.token;
    });

    test('Should register an EXPERT actor with specialization', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Jean Agronomist',
          phone_number: expertPhone,
          password: 'expertPassword',
          role: 'EXPERT',
          expert_specialization: 'Crop Pathology'
        });

      expect(response.status).toBe(201);
      expect(response.body.profile.role).toBe('EXPERT');
      expect(response.body.profile.expertSpecialization).toBe('Crop Pathology');
      expertToken = response.body.token;
    });

    test('Should register an ADMIN actor and generate JWT', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'System Admin',
          phone_number: adminPhone,
          password: 'adminPassword',
          role: 'ADMIN'
        });

      expect(response.status).toBe(201);
      expect(response.body.profile.role).toBe('ADMIN');
      adminToken = response.body.token;
    });
  });

  describe('2. RBAC Access Control Middlewares', () => {

    test('Should deny access to Admin telemetry for a FARMER', async () => {
      const response = await request(app)
        .get('/api/v1/admin/telemetry')
        .set('Authorization', `Bearer ${farmerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error).toContain('Access denied');
    });

    test('Should deny access to Admin telemetry for an EXPERT', async () => {
      const response = await request(app)
        .get('/api/v1/admin/telemetry')
        .set('Authorization', `Bearer ${expertToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error).toContain('Access denied');
    });

    test('Should allow access to Admin telemetry for an ADMIN', async () => {
      const response = await request(app)
        .get('/api/v1/admin/telemetry')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ONLINE');
      expect(response.body).toHaveProperty('uptime_seconds');
    });

    test('Should deny access to Expert guide submission for a FARMER', async () => {
      const response = await request(app)
        .post('/api/v1/expert/knowledge')
        .set('Authorization', `Bearer ${farmerToken}`)
        .send({
          title: 'Root Spacing Guidelines',
          content: 'Keep 30cm spacing.',
          crop_category: 'Maize'
        });

      expect(response.status).toBe(403);
    });

    test('Should allow access to Expert guide submission for an EXPERT', async () => {
      const response = await request(app)
        .post('/api/v1/expert/knowledge')
        .set('Authorization', `Bearer ${expertToken}`)
        .send({
          title: 'Root Spacing Guidelines',
          content: 'Keep 30cm spacing.',
          crop_category: 'Maize'
        });

      expect(response.status).toBe(201);
      expect(response.body.article.status).toBe('PENDING_APPROVAL');
    });

    test('Should allow access to Expert guide submission for an ADMIN', async () => {
      const response = await request(app)
        .post('/api/v1/expert/knowledge')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Root Spacing Guidelines',
          content: 'Keep 30cm spacing.',
          crop_category: 'Maize'
        });

      expect(response.status).toBe(201);
    });
  });
});
