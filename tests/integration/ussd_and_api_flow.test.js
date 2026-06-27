const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/config/database');

describe('AgriYouthConnectAI E2E Integration Suite', () => {
  let authToken = '';
  let uniquePhone = '';

  beforeAll(async () => {
    // Generate a unique phone number for registration testing
    uniquePhone = `+250788${Math.floor(100000 + Math.random() * 900000)}`;
  });

  afterAll(async () => {
    // Clean up test database connections
    await db.pool.end();
  });

  describe('1. USSD Webhook Interface (Africa\'s Talking plain-text parser)', () => {
    
    test('Should return welcome main menu on empty dial string', async () => {
      const response = await request(app)
        .post('/api/v1/ussd')
        .type('form')
        .send({
          sessionId: 'session_e2e_1',
          phoneNumber: uniquePhone,
          networkCode: 'MTN',
          text: ''
        });

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/plain');
      expect(response.text).toContain('CON Welcome to AgriYouthConnect.');
      expect(response.text).toContain('1. Live Market Prices');
    });

    test('Should return crop selection menu when text input is "1"', async () => {
      const response = await request(app)
        .post('/api/v1/ussd')
        .type('form')
        .send({
          sessionId: 'session_e2e_1',
          phoneNumber: uniquePhone,
          networkCode: 'MTN',
          text: '1'
        });

      expect(response.status).toBe(200);
      expect(response.text).toContain('CON Choose crop for live prices:');
      expect(response.text).toContain('1. Maize');
    });

    test('Should return live Maize prices when text input is "1*1"', async () => {
      const response = await request(app)
        .post('/api/v1/ussd')
        .type('form')
        .send({
          sessionId: 'session_e2e_1',
          phoneNumber: uniquePhone,
          networkCode: 'MTN',
          text: '1*1'
        });

      expect(response.status).toBe(200);
      expect(response.text).toContain('END Live Maize Prices:');
      expect(response.text).toContain('Kimironko Market');
    });
  });

  describe('2. Mobile REST API & Authentication Lifecycle', () => {

    test('Should successfully register a new farmer and return profile + JWT token', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Habimana Paul Integration',
          district: 'Rubavu',
          sector: 'Gisenyi',
          cropType: 'Maize,Beans',
          phone_number: uniquePhone,
          password: 'securePassword123',
          language_preference: 'rw'
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('token');
      expect(response.body.profile.name).toBe('Habimana Paul Integration');
      expect(response.body.profile.district).toBe('Rubavu');
      
      authToken = response.body.token;
    });

    test('Should verify JWT authentication and execute profile PATCH update (Offline Cache Sync)', async () => {
      expect(authToken).toBeTruthy();

      const response = await request(app)
        .patch('/api/v1/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Habimana Paul Modified',
          district: 'Musanze',
          sector: 'Kinigi',
          cropType: 'Irish Potatoes',
          farmSize: 2.5,
          experienceLevel: 'Expert'
        });

      expect(response.status).toBe(200);
      expect(response.body.profile.name).toBe('Habimana Paul Modified');
      expect(response.body.profile.district).toBe('Musanze');
      expect(response.body.profile.cropType).toBe('Irish Potatoes');
    });
  });

  describe('3. REST AI Advisory & Forecast Flow', () => {

    test('Should trigger predictions, fetch FastAPI parameters, and handle offline safety fallbacks', async () => {
      expect(authToken).toBeTruthy();

      const response = await request(app)
        .post('/api/v1/advisory')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          district: 'Musanze',
          sector: 'Kinigi',
          crop_type: 'Irish Potatoes',
          current_month: 'October'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('optimal_planting_window');
      expect(response.body).toHaveProperty('input_optimization');
      expect(response.body.input_optimization).toHaveProperty('fertilizer_type');
      expect(response.body).toHaveProperty('risk_metrics');
      expect(response.body.risk_metrics.length).toBe(3);
    });
  });
});
