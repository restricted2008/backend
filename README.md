# KrishiRaksha Backend

Production-grade REST backend for the KrishiRaksha agricultural traceability platform.

## Features

- ✅ **Role-based Authentication** (Farmer, Distributor, Retailer, Consumer, Admin)
- ✅ **Internationalization (i18n)** - Support for 13+ Indian languages (Hindi, Telugu, Tamil, Marathi, Gujarati, Kannada, Odia, Punjabi, Malayalam, Bengali, Urdu, Assamese)
- ✅ **Accessibility** - ARIA-friendly responses, screen-reader support
- ✅ **Batch Lifecycle Management** with QR code generation and blockchain integration
- ✅ **Offline-First Sync** with conflict resolution, idempotency, and version-based optimistic locking
- ✅ **Reviews, Ratings & Feedback** - Consumer/retailer reviews with admin moderation
- ✅ **Fraud Detection & Flagging** - Comprehensive fraud detection with review queues
- ✅ **Advanced Admin Analytics** - Granular metrics, activity logs, user summaries, fraud triggers
- ✅ **File Storage** with MinIO (enhanced security validation)
- ✅ **Wallet & Payout** system for farmers
- ✅ **Admin Dashboard** with analytics and fraud detection
- ✅ **Mock/Storybook Data Endpoint** - Frontend development support
- ✅ **Comprehensive Testing** (Jest + Supertest) with internationalized test cases
- ✅ **Docker Support** with docker-compose for local development
- ✅ **OpenAPI 3.0** specification and Postman collection
- ✅ **Demo Data Seed Script** - Quick setup with `npm run seed`

## Tech Stack

- **Runtime**: Node.js 20+ LTS
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Cache/Queue**: Redis
- **Storage**: MinIO
- **Authentication**: JWT (RS256/HS256)
- **Validation**: Joi + Celebrate
- **Testing**: Jest + Supertest
- **Logging**: Winston
- **Deployment**: Vercel (serverless)

## Quick Start

### Prerequisites

- Node.js 20+ and npm
- Docker and Docker Compose (for local development)
- MongoDB (if not using Docker)
- Redis (if not using Docker)

### Local Development with Docker

1. **Clone and navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Copy environment file:**
   ```bash
   cp .env.example .env
   ```

3. **Start services with Docker Compose:**
   ```bash
   docker-compose up -d
   ```
   This will start:
   - MongoDB on port 27017
   - Redis on port 6379
   - MinIO on ports 9000 (API) and 9001 (Console)
   - Backend API on port 3000

4. **Install dependencies:**
   ```bash
   npm install
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```

6. **Access services:**
   - API: http://localhost:3000
   - Health Check: http://localhost:3000/healthz
   - MinIO Console: http://localhost:9001 (minioadmin/minioadmin)

### Local Development without Docker

1. **Install MongoDB and Redis locally**

2. **Copy environment file:**
   ```bash
   cp .env.example .env
   ```

3. **Update `.env` with your local MongoDB and Redis URLs**

4. **Install dependencies:**
   ```bash
   npm install
   ```

5. **Start the server:**
   ```bash
   npm run dev
   ```

## Environment Variables

See `.env.example` for all required environment variables. Key variables:

- `MONGO_URI`: MongoDB connection string
- `REDIS_URL`: Redis connection URL
- `JWT_SECRET` or `JWT_PRIVATE_KEY`/`JWT_PUBLIC_KEY`: JWT configuration
- `S3_ENDPOINT`: MinIO endpoint
- `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY`: MinIO credentials

## API Documentation

### Base URL
- Local: `http://localhost:3000/api/v1`
- Production: `https://api.krishiraksha.com/api/v1`

### Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <accessToken>
```

### Response Format

All responses include i18n and accessibility support. Language can be specified via:
- Query parameter: `?lang=hi` (Hindi), `?lang=te` (Telugu), etc.
- Header: `X-Language: hi` or `Accept-Language: hi-IN`

**Success Response:**
```json
{
  "success": true,
  "code": "SUCCESS",
  "message": "Operation successful",
  "ariaLabel": "Status: Operation successful",
  "role": "status",
  "lang": "en",
  "data": { ... }
}
```

**Error Response (Accessible):**
```json
{
  "success": false,
  "code": "ERROR_CODE",
  "message": "Error message",
  "ariaLabel": "Error occurred: Error message",
  "role": "alert",
  "lang": "en",
  "details": { ... }
}
```

### Core Endpoints

#### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/verify-otp` - Verify OTP (optional)
- `POST /api/v1/auth/token/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout

#### Batches
- `POST /api/v1/batches` - Create batch
- `GET /api/v1/batches` - List batches
- `GET /api/v1/batches/:batchId` - Get batch details
- `PATCH /api/v1/batches/:batchId/status` - Update batch status
- `POST /api/v1/batches/:batchId/generate-qr` - Generate QR signing payload
- `POST /api/v1/batches/:batchId/scan` - Scan batch QR code

#### Offline Sync
- `POST /api/v1/sync/push` - Push offline operations
- `GET /api/v1/sync/pull` - Pull server events

#### Webhooks
- `POST /api/v1/webhooks/blockchain/signed` - Blockchain signed QR webhook

#### Admin
- `GET /api/v1/admin/overview` - Admin dashboard overview (enhanced analytics)
- `GET /api/v1/admin/fraud-alerts` - Fraud alerts
- `GET /api/v1/admin/activity-logs` - Batch activity logs with filters
- `GET /api/v1/admin/user-summaries` - User summaries with role/KYC filters
- `GET /api/v1/admin/fraud-triggers` - Fraud detection triggers
- `POST /api/v1/admin/blacklist/user/:id` - Blacklist user
- `POST /api/v1/admin/blacklist/batch/:id` - Blacklist batch

#### Reviews & Ratings
- `POST /api/v1/reviews` - Create/update review
- `GET /api/v1/reviews/batch/:batchId` - Get batch reviews
- `GET /api/v1/reviews/user/:userId` - Get user's reviews
- `DELETE /api/v1/reviews/:reviewId` - Delete review

#### Fraud Flagging
- `POST /api/v1/fraud/flag` - Flag fraud (batch/user/review/transaction)
- `GET /api/v1/fraud/flags` - Get fraud flags (admin only)
- `PATCH /api/v1/fraud/flags/:flagId` - Update fraud flag status (admin)

#### Wallet
- `GET /api/v1/wallet/:userId` - Get wallet balance
- `POST /api/v1/wallet/:userId/request-payout` - Request payout
- `POST /api/v1/wallet/complete-payout` - Complete payout (admin)

#### Uploads
- `POST /api/v1/uploads` - Upload file (enhanced security validation)
- `POST /api/v1/uploads/multiple` - Upload multiple files

#### Mock/Storybook Data
- `GET /api/v1/mock/data` - Get mock data for frontend development

See `openapi.yaml` for complete API documentation.

## Demo Data Seeding

Populate the database with demo data for all roles, batches, reviews, and audit logs:

```bash
npm run seed
```

This creates:
- Demo users for all roles (farmer, distributor, retailer, consumer, admin)
- Demo batches with various statuses
- Demo reviews and ratings
- Demo audit logs and fraud flags

**Demo Credentials:**
- Farmer: `ram.singh@demo.krishiraksha.com` / `Demo@123`
- Distributor: `mohammed.ali@demo.krishiraksha.com` / `Demo@123`
- Retailer: `priya.sharma@demo.krishiraksha.com` / `Demo@123`
- Consumer: `amit.patel@demo.krishiraksha.com` / `Demo@123`
- Admin: `admin@krishiraksha.com` / `Admin@123`

## Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run integration tests only
npm run test:integration

# Watch mode
npm run test:watch
```

## Code Quality

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix
```

## Integration with Frontend

To connect the frontend to this backend:

1. **Set frontend environment variable:**
   ```env
   VITE_API_BASE_URL=http://localhost:3000/api/v1
   ```

2. **Update frontend API service** (if needed) to match the `/api/v1` base path.

3. **Start frontend:**
   ```bash
   cd ../KrishiRaksha-Frontend
   npm install
   npm run dev
   ```

## Docker Deployment

### Build Docker Image
```bash
docker build -t krishiraksha-backend .
```

### Run with Docker Compose
```bash
docker-compose up -d
```

## Vercel Deployment (GitHub)

### Prerequisites
1. Push your code to a GitHub repository
2. Sign up for a free account at [vercel.com](https://vercel.com)

### Deployment Steps

1. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```

2. **Import to Vercel:**
   - Go to [vercel.com](https://vercel.com) and sign in with GitHub
   - Click "Add New Project"
   - Import your KrishiRaksha-Backend repository
   - Vercel will auto-detect the Node.js project

3. **Configure Environment Variables in Vercel:**
   In the Vercel dashboard, add these environment variables:
   ```
   NODE_ENV=production
   MONGO_URI=<your-mongodb-atlas-uri>
   REDIS_URL=<your-redis-url>
   JWT_SECRET=<strong-secret-key>
   JWT_ALGORITHM=HS256
   ACCESS_TOKEN_TTL=15m
   REFRESH_TOKEN_TTL=7d
   S3_ENDPOINT=<your-minio-endpoint>
   S3_USE_SSL=true
   MINIO_ACCESS_KEY=<your-minio-key>
   MINIO_SECRET_KEY=<your-minio-secret>
   S3_BUCKET=krishiraksha-uploads
   BLOCKCHAIN_RPC_URL=https://polygon-rpc.com
   BLOCKCHAIN_NETWORK=polygon
   CORS_ORIGIN=<your-frontend-url>
   AUTH0_DOMAIN=<your-auth0-domain>
   AUTH0_CLIENT_ID=<your-auth0-client-id>
   AUTH0_CLIENT_SECRET=<your-auth0-secret>
   AUTH0_AUDIENCE=<your-auth0-audience>
   ```

4. **Deploy:**
   - Click "Deploy"
   - Vercel will build and deploy your application
   - You'll get a production URL like `https://krishiraksha-backend.vercel.app`

5. **Set up MongoDB Atlas:**
   - Go to [mongodb.com/atlas](https://www.mongodb.com/atlas)
   - Create a free cluster
   - Whitelist Vercel's IP addresses (or use 0.0.0.0/0 for all IPs)
   - Get your connection string and add it to Vercel environment variables

6. **Set up Redis (Upstash recommended for Vercel):**
   - Go to [upstash.com](https://upstash.com)
   - Create a free Redis database
   - Copy the Redis URL and add it to Vercel environment variables

7. **Set up MinIO (or use alternative like Cloudinary):**
   - Deploy MinIO on a separate server or use managed storage
   - Add MinIO endpoint and credentials to Vercel environment variables

### Automatic Deployments
- Every push to `main` branch will trigger automatic deployment
- Pull requests create preview deployments automatically
- Check deployment status in the Vercel dashboard

### Custom Domain (Optional)
1. Go to your Vercel project settings
2. Add your custom domain
3. Update your DNS records as instructed by Vercel

## Docker Deployment (Alternative)

If you prefer Docker instead of Vercel:

## Project Structure

```
backend/
├── src/
│   ├── config/          # Database, Redis, storage config
│   ├── controllers/     # Request handlers (auth, batch, admin, review, fraud, mock)
│   ├── middlewares/     # Auth, validation, error handling, i18n
│   ├── models/          # Mongoose schemas (User, Batch, Review, FraudFlag, Audit, etc.)
│   ├── routes/          # Express routes
│   ├── services/        # Business logic
│   ├── utils/           # Utilities (JWT, logger, response, i18n)
│   ├── docs/            # Documentation (RBAC, offline sync, API versioning, integration)
│   └── index.js         # Application entry point
├── tests/               # Test files (unit, integration, i18n)
├── scripts/             # Utility scripts (seed-demo-data, migrate, etc.)
├── Dockerfile
├── docker-compose.yml
├── package.json
├── openapi.yaml         # OpenAPI 3.0 specification
└── README.md
```

## Offline Sync Flow

1. **Client pushes operations:**
   ```json
   POST /api/v1/sync/push
   {
     "deviceId": "device-123",
     "operations": [
       {
         "opId": "op-1",
         "method": "POST",
         "path": "/batches",
         "body": { ... },
         "clientTimestamp": "2024-01-15T10:00:00Z"
       }
     ]
   }
   ```

2. **Server processes operations with idempotency checks and conflict detection**

3. **Client pulls server events:**
   ```json
   GET /api/v1/sync/pull?deviceId=device-123&since=2024-01-15T00:00:00Z
   ```

4. **Server returns events for client to apply locally**

## QR Code Blockchain Integration

1. **Generate QR payload:**
   ```bash
   POST /api/v1/batches/:batchId/generate-qr
   ```
   Returns `qrSigningRequestId` and canonical payload.

2. **Smart contract team signs payload and calls webhook:**
   ```bash
   POST /api/v1/webhooks/blockchain/signed
   {
     "qrSigningRequestId": "QR-REQ-...",
     "signature": "...",
     "txHash": "0x...",
     "network": "ethereum"
   }
   ```

3. **Backend updates batch with blockchain anchor data**

## Documentation

### Comprehensive Guides

- **[RBAC Documentation](./src/docs/rbac-documentation.md)** - Complete role-to-route mapping and access control
- **[Offline Sync Guide](./src/docs/offline-sync.md)** - Conflict resolution, idempotency, and sync flow
- **[Smart Contract Integration](./src/docs/integration-guide.md)** - Blockchain QR code signing integration
- **[API Versioning](./src/docs/api-versioning.md)** - Versioning strategy and deprecation guidelines

### Key Features Documentation

- **Internationalization**: All endpoints support 13+ Indian languages via `?lang=` query param or headers
- **Accessibility**: All responses include ARIA labels and roles for screen readers
- **Security**: Enhanced file upload validation, JWT config separation (dev/prod), error boundaries
- **Fraud Detection**: Multi-layered fraud detection with review queues and status management

## Hackathon Presentation

### Quick Demo Setup

1. **Start services:**
   ```bash
   docker-compose up -d
   npm install
   npm run seed  # Populate demo data
   npm run dev
   ```

2. **Demo endpoints to showcase:**
   - i18n: `GET /api/v1/batches?lang=hi` (Hindi)
   - Reviews: `GET /api/v1/reviews/batch/{batchId}`
   - Admin Analytics: `GET /api/v1/admin/overview` (with admin token)
   - Fraud Detection: `GET /api/v1/admin/fraud-triggers`
   - Mock Data: `GET /api/v1/mock/data` (works even with empty DB)

3. **Key Features to Highlight:**
   - Multi-language support (13+ Indian languages)
   - Accessibility (ARIA-friendly responses)
   - Comprehensive fraud detection
   - Offline sync with conflict resolution
   - Advanced admin analytics
   - Production-ready security

### Presentation Flow

1. **Overview** - Show API structure and features
2. **i18n Demo** - Switch languages and show translations
3. **Reviews & Ratings** - Show consumer feedback system
4. **Admin Dashboard** - Demonstrate analytics and fraud detection
5. **Offline Sync** - Explain conflict resolution
6. **Security** - Highlight file validation, error boundaries
7. **Integration** - Smart contract integration guide

## Contributing

1. Follow ESLint rules
2. Write tests for new features (including i18n test cases)
3. Update OpenAPI spec for all new endpoints
4. Add RBAC documentation for new routes
5. Update this README if needed
6. Follow accessibility guidelines for all responses

## License

MIT

## Support

For issues and questions, contact: support@krishiraksha.com

