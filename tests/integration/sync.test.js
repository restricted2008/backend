import request from 'supertest';
import app from '../../src/index.js';
import User from '../../src/models/User.js';
import { connectDB, disconnectDB } from '../../src/config/database.js';

let authToken;
let userId;

describe('Offline Sync API', () => {
  beforeAll(async () => {
    await connectDB();
    
    const user = await User.create({
      name: 'Test User',
      phone: '+911111111111',
      passwordHash: await User.hashPassword('password123'),
      roles: ['farmer'],
    });
    userId = user._id.toString();

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ phone: '+911111111111', password: 'password123' });
    
    authToken = loginRes.body.data.accessToken;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await disconnectDB();
  });

  describe('POST /api/v1/sync/push', () => {
    it('should process sync push operations', async () => {
      const syncData = {
        deviceId: 'test-device-123',
        operations: [
          {
            opId: 'op-1',
            method: 'POST',
            path: '/batches',
            body: {
              produceType: 'wheat',
              quantity: 500,
            },
            clientTimestamp: new Date().toISOString(),
          },
        ],
      };

      const response = await request(app)
        .post('/api/v1/sync/push')
        .set('Authorization', `Bearer ${authToken}`)
        .send(syncData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.applied).toBeDefined();
      expect(response.body.data.serverTime).toBeDefined();
    });
  });

  describe('GET /api/v1/sync/pull', () => {
    it('should return sync events', async () => {
      const response = await request(app)
        .get('/api/v1/sync/pull')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ deviceId: 'test-device-123' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toBeDefined();
      expect(Array.isArray(response.body.data.events)).toBe(true);
    });
  });
});

