/**
 * Demo Data Seed Script
 * Populates the database with demo accounts for all roles, demo batches, and fake event logs
 * 
 * Usage: npm run seed
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../src/models/User.js';
import Batch from '../src/models/Batch.js';
import Review from '../src/models/Review.js';
import Audit from '../src/models/Audit.js';
import FraudFlag from '../src/models/FraudFlag.js';

dotenv.config();

const MONGODB_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/krishiraksha';

// Demo users data with localized names
const demoUsers = [
  {
    name: 'Ram Singh (Farmer)',
    phone: '+911234567890',
    email: 'ram.singh@demo.krishiraksha.com',
    password: 'Demo@123',
    roles: ['farmer'],
    profile: { village: 'Village A', language: 'hi', fpoId: 'FPO001' },
    kyc: { status: 'verified' },
    wallet: { balance: 5000 },
  },
  {
    name: 'Rajesh Kumar (Farmer)',
    phone: '+911234567891',
    email: 'rajesh.kumar@demo.krishiraksha.com',
    password: 'Demo@123',
    roles: ['farmer'],
    profile: { village: 'Village B', language: 'te', fpoId: 'FPO002' },
    kyc: { status: 'verified' },
    wallet: { balance: 3200 },
  },
  {
    name: 'Mohammed Ali (Distributor)',
    phone: '+911234567892',
    email: 'mohammed.ali@demo.krishiraksha.com',
    password: 'Demo@123',
    roles: ['distributor'],
    profile: { language: 'ur' },
    kyc: { status: 'verified' },
  },
  {
    name: 'Priya Sharma (Retailer)',
    phone: '+911234567893',
    email: 'priya.sharma@demo.krishiraksha.com',
    password: 'Demo@123',
    roles: ['retailer'],
    profile: { language: 'hi' },
    kyc: { status: 'verified' },
  },
  {
    name: 'Amit Patel (Consumer)',
    phone: '+911234567894',
    email: 'amit.patel@demo.krishiraksha.com',
    password: 'Demo@123',
    roles: ['consumer'],
    profile: { language: 'gu' },
  },
  {
    name: 'Admin User',
    phone: '+911234567895',
    email: 'admin@krishiraksha.com',
    password: 'Admin@123',
    roles: ['admin'],
    profile: { language: 'en' },
    kyc: { status: 'verified' },
  },
];

// Demo batches
const produceTypes = ['wheat', 'rice', 'tomato', 'potato', 'onion', 'pulses'];
const statuses = ['registered', 'in_transit', 'stored', 'inspected', 'sold', 'spoiled'];

// Generate demo batches
function generateDemoBatches(farmerIds) {
  const batches = [];
  const today = new Date();

  farmerIds.forEach((farmerId, idx) => {
    for (let i = 0; i < 3; i++) {
      const statusIdx = Math.min(i + Math.floor(idx / 2), statuses.length - 1);
      const harvestDate = new Date(today);
      harvestDate.setDate(harvestDate.getDate() - (30 - i * 10));

      batches.push({
        batchId: `DEMO-BATCH-${String(idx + 1).padStart(3, '0')}-${String(i + 1).padStart(2, '0')}`,
        owner: farmerId,
        produceType: produceTypes[idx % produceTypes.length],
        variety: `Variety ${i + 1}`,
        grade: ['A', 'B', 'A+'][i],
        quantity: [100, 250, 500][i],
        unit: 'kg',
        harvestDate,
        location: {
          lat: 28.6139 + (Math.random() - 0.5) * 0.1,
          lng: 77.2090 + (Math.random() - 0.5) * 0.1,
          address: `Demo Location ${idx + 1}-${i + 1}`,
        },
        status: statuses[statusIdx],
        scanCount: Math.floor(Math.random() * 10),
        history: [
          {
            by: farmerId,
            role: 'farmer',
            status: 'registered',
            notes: 'Demo batch registered',
            timestamp: harvestDate,
            location: {
              lat: 28.6139,
              lng: 77.2090,
              address: 'Demo Location',
            },
          },
        ],
        metadata: {
          averageRating: (3.5 + Math.random() * 1.5).toFixed(2),
          reviewCount: Math.floor(Math.random() * 5),
        },
        createdAt: harvestDate,
      });
    }
  });

  return batches;
}

// Generate demo reviews
function generateDemoReviews(batchIds, consumerId) {
  const reviews = [];
  
  batchIds.slice(0, 5).forEach((batchId, idx) => {
    reviews.push({
      batchId,
      userId: consumerId,
      userName: 'Amit Patel',
      rating: [4, 5, 4, 3, 5][idx],
      comment: ['Great quality!', 'Fresh produce', 'Good value', 'Average quality', 'Excellent!'][idx],
      emoji: ['👍', '⭐', '👍', '😐', '⭐'][idx],
    });
  });

  return reviews;
}

// Generate demo audit logs
function generateDemoAudits(userIds, batchIds) {
  const audits = [];
  const eventTypes = [
    'BATCH_CREATED',
    'BATCH_STATUS_UPDATED',
    'BATCH_SCANNED',
    'BATCH_VERIFIED',
    'USER_REGISTERED',
    'WALLET_TRANSACTION',
  ];

  for (let i = 0; i < 50; i++) {
    audits.push({
      eventType: eventTypes[Math.floor(Math.random() * eventTypes.length)],
      actor: userIds[Math.floor(Math.random() * userIds.length)],
      batchId: batchIds[Math.floor(Math.random() * batchIds.length)],
      payload: {
        demo: true,
        index: i,
      },
      processed: Math.random() > 0.3,
      processedAt: Math.random() > 0.3 ? new Date() : null,
      createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
    });
  }

  return audits;
}

async function seedDemoData() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing demo data (optional - comment out to keep existing data)
    console.log('Clearing existing demo data...');
    await User.deleteMany({ email: { $regex: '@demo.krishiraksha.com|admin@krishiraksha.com' } });
    await Batch.deleteMany({ batchId: { $regex: '^DEMO-' } });
    await Review.deleteMany({});
    await Audit.deleteMany({ 'payload.demo': true });
    await FraudFlag.deleteMany({});

    console.log('Creating demo users...');
    const createdUsers = [];
    for (const userData of demoUsers) {
      const passwordHash = await User.hashPassword(userData.password);
      const user = new User({
        ...userData,
        passwordHash,
      });
      await user.save();
      createdUsers.push(user);
      console.log(`Created user: ${user.name} (${user.email})`);
    }

    const farmerIds = createdUsers.filter(u => u.roles.includes('farmer')).map(u => u._id);
    const adminId = createdUsers.find(u => u.roles.includes('admin'))._id;
    const consumerId = createdUsers.find(u => u.roles.includes('consumer'))._id;

    console.log('Creating demo batches...');
    const demoBatches = generateDemoBatches(farmerIds);
    const createdBatches = [];
    for (const batchData of demoBatches) {
      const batch = new Batch(batchData);
      await batch.save();
      createdBatches.push(batch);
    }
    console.log(`Created ${createdBatches.length} demo batches`);

    const batchIds = createdBatches.map(b => b._id);

    console.log('Creating demo reviews...');
    const demoReviews = generateDemoReviews(batchIds, consumerId);
    for (const reviewData of demoReviews) {
      const review = new Review(reviewData);
      await review.save();
    }
    console.log(`Created ${demoReviews.length} demo reviews`);

    console.log('Creating demo audit logs...');
    const userIds = createdUsers.map(u => u._id);
    const demoAudits = generateDemoAudits(userIds, batchIds);
    await Audit.insertMany(demoAudits);
    console.log(`Created ${demoAudits.length} demo audit logs`);

    console.log('Creating demo fraud flags...');
    const fraudFlags = [
      {
        type: 'batch',
        entityId: batchIds[0],
        entityType: 'Batch',
        flaggedBy: consumerId,
        reason: 'Suspicious batch activity detected',
        severity: 'medium',
        status: 'pending',
      },
      {
        type: 'review',
        entityId: demoReviews[0]._id,
        entityType: 'Review',
        flaggedBy: adminId,
        reason: 'Potential fake review',
        severity: 'low',
        status: 'under_review',
        reviewedBy: adminId,
        reviewedAt: new Date(),
      },
    ];

    for (const flagData of fraudFlags) {
      const flag = new FraudFlag(flagData);
      await flag.save();
    }
    console.log(`Created ${fraudFlags.length} demo fraud flags`);

    console.log('\n✅ Demo data seeding completed!');
    console.log('\nDemo credentials:');
    console.log('Farmer: ram.singh@demo.krishiraksha.com / Demo@123');
    console.log('Distributor: mohammed.ali@demo.krishiraksha.com / Demo@123');
    console.log('Retailer: priya.sharma@demo.krishiraksha.com / Demo@123');
    console.log('Consumer: amit.patel@demo.krishiraksha.com / Demo@123');
    console.log('Admin: admin@krishiraksha.com / Admin@123');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding demo data:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

// Run seed
seedDemoData();

