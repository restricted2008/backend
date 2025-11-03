# Quick Start Guide

## Prerequisites
- Node.js 20+ installed
- Docker and Docker Compose (for easy local setup)

## Step 1: Setup Environment

```bash
cd backend
cp .env.example .env
# Edit .env if needed (defaults work for local dev)
```

## Step 2: Start Services with Docker

```bash
docker-compose up -d
```

This starts:
- MongoDB (port 27017)
- Redis (port 6379)
- MinIO (ports 9000, 9001)

## Step 3: Install Dependencies

```bash
npm install
```

## Step 4: Start Backend Server

```bash
npm run dev
```

Server will start on http://localhost:3000

## Step 5: Verify Installation

```bash
# Health check
curl http://localhost:3000/healthz

# Should return: {"status":"ok","timestamp":"..."}
```

## Test API

```bash
# Register a user
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Farmer","phone":"+911234567890","password":"password123","role":"farmer"}'

# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"+911234567890","password":"password123"}'
```

## Access MinIO Console

- URL: http://localhost:9001
- Username: minioadmin
- Password: minioadmin

## Next Steps

1. Import `postman_collection.json` into Postman for API testing
2. Review `README.md` for detailed documentation
3. Check `INTEGRATION_GUIDE.md` for frontend integration

## Troubleshooting

- **Port already in use**: Change PORT in .env
- **MongoDB connection error**: Ensure Docker containers are running (`docker-compose ps`)
- **Redis connection error**: Check REDIS_URL in .env

## Run Tests

```bash
npm test
```

