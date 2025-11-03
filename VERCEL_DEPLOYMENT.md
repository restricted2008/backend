# KrishiRaksha Backend - Vercel Deployment Guide

## ✅ Changes Made

### 1. Removed AWS Dependencies
- ❌ Removed `aws-sdk` from package.json
- ❌ Removed AWS S3 code from `src/services/storage.js`
- ❌ Removed AWS environment variables from `.env`
- ✅ Now using MinIO only for file storage

### 2. Added Vercel Configuration
- ✅ Created `vercel.json` for serverless deployment
- ✅ Created `.vercelignore` to exclude unnecessary files
- ✅ Updated README.md with Vercel deployment instructions

## 🚀 Quick Deployment Steps

### Step 1: Push to GitHub
```bash
# If not already initialized
git init

# Add all files
git add .

# Commit changes
git commit -m "Remove AWS, add Vercel deployment"

# Add your GitHub repository as remote
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git

# Push to GitHub
git push -u origin main
```

### Step 2: Deploy to Vercel
1. Go to [vercel.com](https://vercel.com)
2. Sign in with GitHub
3. Click "Add New Project"
4. Select your `KrishiRaksha-Backend` repository
5. Vercel will auto-detect it as a Node.js project
6. Click "Deploy"

### Step 3: Configure Environment Variables in Vercel
In your Vercel project dashboard, go to Settings > Environment Variables and add:

#### Required Variables:
```
NODE_ENV=production
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/krishiraksha
JWT_SECRET=your_strong_secret_key_here
JWT_ALGORITHM=HS256
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL=7d
```

#### Database & Cache:
```
REDIS_URL=redis://default:password@redis-endpoint:port
```

#### Storage (MinIO):
```
S3_ENDPOINT=https://your-minio-endpoint.com
S3_USE_SSL=true
MINIO_ACCESS_KEY=your_minio_access_key
MINIO_SECRET_KEY=your_minio_secret_key
S3_BUCKET=krishiraksha-uploads
```

#### Blockchain (Polygon):
```
BLOCKCHAIN_RPC_URL=https://polygon-rpc.com
BLOCKCHAIN_NETWORK=polygon
BLOCKCHAIN_PRIVATE_KEY=
DEFAULT_WALLET_ADDRESS=0xFd2Af06A9a8A51B867f8520677C73E38255b7cBD
```

#### Auth0:
```
AUTH0_DOMAIN=your-domain.auth0.com
AUTH0_CLIENT_ID=your_client_id
AUTH0_CLIENT_SECRET=your_client_secret
AUTH0_AUDIENCE=your_audience
```

#### CORS:
```
CORS_ORIGIN=https://your-frontend.vercel.app,https://www.yourdomain.com
```

## 📦 Required External Services

### 1. MongoDB Atlas (Database)
- Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas)
- Create a free M0 cluster
- Network Access: Add `0.0.0.0/0` (or Vercel IPs)
- Get connection string and add to `MONGO_URI`

### 2. Upstash Redis (Cache)
- Sign up at [upstash.com](https://upstash.com)
- Create a Redis database
- Copy the connection URL to `REDIS_URL`

### 3. MinIO Storage
**Option A: Deploy MinIO on separate server**
- Deploy MinIO on Railway, DigitalOcean, or AWS EC2
- Use public endpoint in `S3_ENDPOINT`

**Option B: Use alternative storage**
- Consider Cloudinary, Uploadcare, or Supabase Storage
- Update storage service code accordingly

## 🔄 Automatic Deployments

Once connected to GitHub:
- ✅ Push to `main` branch → Auto-deploys to production
- ✅ Create Pull Request → Auto-creates preview deployment
- ✅ Merge PR → Auto-deploys to production

## 🌐 Your Deployment URL

After deployment, Vercel will provide:
- Production URL: `https://krishiraksha-backend.vercel.app`
- Preview URLs for each PR

## 🔧 Local Development

To test locally after changes:
```bash
# Install dependencies (removes AWS SDK)
npm install

# Update .env with local MinIO settings
# Start Docker services
docker-compose up -d

# Run development server
npm run dev
```

## ⚠️ Important Notes

1. **File Uploads**: MinIO must be accessible from Vercel
   - Deploy MinIO with public endpoint
   - OR use managed storage service (Cloudinary, etc.)

2. **Environment Variables**: Never commit `.env` to Git
   - All secrets should be in Vercel dashboard only

3. **Database**: Use MongoDB Atlas, not local MongoDB
   - Free tier is sufficient for testing

4. **Redis**: Use Upstash or Redis Cloud
   - Required for caching and rate limiting

## 🎯 Next Steps

1. ✅ Push code to GitHub
2. ✅ Import to Vercel
3. ✅ Add environment variables
4. ✅ Set up MongoDB Atlas
5. ✅ Set up Upstash Redis
6. ✅ Deploy MinIO or use alternative storage
7. ✅ Test your API endpoints
8. ✅ Update frontend to use new API URL

## 📝 Testing Your Deployment

After deployment, test these endpoints:
```bash
# Health check
curl https://your-app.vercel.app/healthz

# API test
curl https://your-app.vercel.app/api/v1/mock/data
```

## 🆘 Troubleshooting

**Build fails?**
- Check Vercel build logs
- Ensure all dependencies are in package.json
- Verify Node.js version (20+)

**Database connection fails?**
- Check MongoDB Atlas network access
- Verify connection string format
- Ensure IP whitelist includes Vercel

**Storage errors?**
- Verify MinIO endpoint is accessible
- Check MinIO credentials
- Ensure S3_USE_SSL matches your setup

## 📞 Support

For issues:
1. Check Vercel deployment logs
2. Review environment variables
3. Test external services (MongoDB, Redis, MinIO)
4. Check application logs in Vercel dashboard
