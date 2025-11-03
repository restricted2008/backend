# Quick AWS S3 Setup

## 1. Create S3 Bucket

- **Name**: `krishiraksha-uploads`
- **Region**: Choose closest (e.g., `ap-south-1` for India)
- **Public Access**: Block all (for security)

## 2. Create IAM User

1. IAM Console → Users → Create user
2. Username: `krishiraksha-s3-user`
3. Attach policy: `AmazonS3FullAccess` (or custom policy)
4. Create access key → Save credentials

## 3. Add to `.env`

```env
USE_AWS_S3=true
AWS_ACCESS_KEY_ID=YOUR_ACCESS_KEY
AWS_SECRET_ACCESS_KEY=YOUR_SECRET_KEY
AWS_REGION=ap-south-1
S3_BUCKET=krishiraksha-uploads
S3_ACL=private
```

## 4. Test

```bash
npm run dev
# Look for: "AWS S3 storage initialized"
```

## Full Guide

See `AWS_S3_SETUP.md` for complete setup with security best practices.

