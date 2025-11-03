import request from 'supertest';
import app from '../../src/index.js';
import User from '../../src/models/User.js';
import Batch from '../../src/models/Batch.js';
import { connectDB, disconnectDB } from '../../src/config/database.js';

let authToken;
let userId;

describe('Batch API', () => {
  beforeAll(async () => {
    await connectDB();
    
    // Create test user and get token
    const user = await User.create({
      name: 'Test Farmer',
      phone: '+919876543210',
      passwordHash: await User.hashPassword('password123'),
      roles: ['farmer'],
    });
    userId = user._id.toString();

    // Login to get token
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ phone: '+919876543210', password: 'password123' });
    
    authToken = loginRes.body.data.accessToken;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Batch.deleteMany({});
    await disconnectDB();
  });

  describe('POST /api/v1/batches', () => {
    it('should create a new batch', async () => {
      const batchData = {
        produceType: 'wheat',
        quantity: 1000,
        unit: 'kg',
        harvestDate: '2024-01-15',
        location: {
          lat: 28.7,
          lng: 77.1,
          address: 'Test Farm, Test Village',
        },
      };

      const response = await request(app)
        .post('/api/v1/batches')
        .set('Authorization', `Bearer ${authToken}`)
        .send(batchData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.batchId).toBeDefined();
      expect(response.body.data.produceType).toBe(batchData.produceType);
    });
  });

  describe('POST /api/v1/batches/:batchId/generate-qr', () => {
    let batchId;

    beforeAll(async () => {
      const batch = await Batch.create({
        batchId: 'TEST-BATCH-001',
        owner: userId,
        produceType: 'wheat',
        quantity: 1000,
        unit: 'kg',
        harvestDate: new Date(),
        location: { lat: 28.7, lng: 77.1 },
        status: 'registered',
      });
      batchId = batch._id.toString();
    });

    it('should generate QR payload', async () => {
      const response = await request(app)
        .post(`/api/v1/batches/${batchId}/generate-qr`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.qrSigningRequestId).toBeDefined();
      expect(response.body.data.payload).toBeDefined();
    });
  });
});

