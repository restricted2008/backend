import request from 'supertest';
import app from '../../src/index.js';
import User from '../../src/models/User.js';
import { connectDB, disconnectDB } from '../../src/config/database.js';

describe('Authentication API', () => {
  beforeAll(async () => {
    await connectDB();
    // Clean up test data
    await User.deleteMany({});
  });

  afterAll(async () => {
    await User.deleteMany({});
    await disconnectDB();
  });

  describe('POST /api/v1/auth/register', () => {
    it('should register a new user', async () => {
      const userData = {
        name: 'Test Farmer',
        phone: '+911234567890',
        password: 'password123',
        role: 'farmer',
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toBeDefined();
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.user.phone).toBe(userData.phone);
    });

    it('should reject duplicate phone number', async () => {
      const userData = {
        name: 'Test Farmer 2',
        phone: '+911234567890',
        password: 'password123',
        role: 'farmer',
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe('DUPLICATE_PHONE');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should login with valid credentials', async () => {
      const credentials = {
        phone: '+911234567890',
        password: 'password123',
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(credentials)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.user).toBeDefined();
    });

    it('should reject invalid credentials', async () => {
      const credentials = {
        phone: '+911234567890',
        password: 'wrongpassword',
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(credentials)
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });
});

