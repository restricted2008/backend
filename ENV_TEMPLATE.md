# Environment Variables Template

## Required Environment Variables

Copy this template to create your `.env` file in `KrishiRaksha-Backend-main/` directory.

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/krishiraksha
REDIS_URL=redis://localhost:6379

# JWT Authentication (Local)
JWT_SECRET=your_jwt_secret_key_change_in_production
JWT_ALGORITHM=HS256
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL=7d

# Auth0 Configuration
AUTH0_DOMAIN=dev-rmy0t3cdrgia2obo.us.auth0.com
AUTH0_CLIENT_ID=cSLOSm4FTUPRpQQO3oSd3nJWJCcRx4jx
AUTH0_CLIENT_SECRET=SL_UScqkxKU_UDjMDJnOVvdxUYeC0sTLrUjCVsTrtI6Kbk6wWujVc9q9QF4QpFji
AUTH0_AUDIENCE=cSLOSm4FTUPRpQQO3oSd3nJWJCcRx4jx

# Blockchain Configuration (Polygon)
BLOCKCHAIN_RPC_URL=https://polygon-rpc.com
BLOCKCHAIN_NETWORK=polygon
BLOCKCHAIN_PRIVATE_KEY=0x...your_private_key_here
DEFAULT_WALLET_ADDRESS=0xFd2Af06A9a8A51B867f8520677C73E38255b7cBD

# Contract Addresses (set after deployment on Polygon)
KRISHIRAKSHA_CONTRACT_ADDRESS=
BATCH_TRACEABILITY_CONTRACT_ADDRESS=
KRISHISETU_CONTRACT_ADDRESS=

# CORS
CORS_ORIGIN=http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000

# Storage (MinIO/S3)
S3_ENDPOINT=http://localhost:9000
S3_BUCKET=krishiraksha-uploads
AWS_ACCESS_KEY_ID=minioadmin
AWS_SECRET_ACCESS_KEY=minioadmin
S3_USE_SSL=false

# Optional: Infura for alternative RPC
INFURA_API_KEY=your_infura_key_here
POLYGON_RPC_URL=https://polygon-rpc.com
```

## Security Notes

⚠️ **IMPORTANT**: 
- Never commit `.env` file to version control
- Rotate secrets periodically
- Use different secrets for development and production
- Keep Auth0 client secret secure (it's used server-side only)

## Verification

After setting up `.env`, verify configuration:

```bash
cd KrishiRaksha-Backend-main
node -e "require('dotenv').config(); console.log('Auth0 Domain:', process.env.AUTH0_DOMAIN);"
```

