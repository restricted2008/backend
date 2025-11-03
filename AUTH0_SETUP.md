# Auth0 Integration Setup

## Configuration

Add the following to your `KrishiRaksha-Backend-main/.env` file:

```env
# Auth0 Configuration
AUTH0_DOMAIN=dev-rmy0t3cdrgia2obo.us.auth0.com
AUTH0_CLIENT_ID=cSLOSm4FTUPRpQQO3oSd3nJWJCcRx4jx
AUTH0_CLIENT_SECRET=SL_UScqkxKU_UDjMDJnOVvdxUYeC0sTLrUjCVsTrtI6Kbk6wWujVc9q9QF4QpFji
AUTH0_AUDIENCE=cSLOSm4FTUPRpQQO3oSd3nJWJCcRx4jx

# Polygon Blockchain Configuration
BLOCKCHAIN_RPC_URL=https://polygon-rpc.com
BLOCKCHAIN_NETWORK=polygon
BLOCKCHAIN_PRIVATE_KEY=0x...your_private_key_here
DEFAULT_WALLET_ADDRESS=0xFd2Af06A9a8A51B867f8520677C73E38255b7cBD

# Contract Addresses (after deployment on Polygon)
KRISHIRAKSHA_CONTRACT_ADDRESS=
BATCH_TRACEABILITY_CONTRACT_ADDRESS=
KRISHISETU_CONTRACT_ADDRESS=
```

## Features

✅ **Dual Authentication Support**
   - Auth0 JWT tokens (primary)
   - Local JWT tokens (fallback)

✅ **Automatic User Creation**
   - Users are automatically created from Auth0 tokens
   - Wallet address from Auth0 custom claims

✅ **Polygon Network Support**
   - Configured for Polygon mainnet
   - Can switch to Mumbai testnet or other networks

## Auth0 Setup

### 1. Configure Auth0 Custom Claims

To include wallet address in JWT tokens, add a custom claim in Auth0:

1. Go to Auth0 Dashboard → APIs → Your API
2. Click "Settings" → "Scopes"
3. Add custom claim: `https://krishiraksha.com/wallet_address`
4. Add custom claim: `https://krishiraksha.com/roles`

### 2. Configure Rules (Optional)

Create an Auth0 Rule to add wallet address to tokens:

```javascript
function addWalletAddress(user, context, callback) {
  const namespace = 'https://krishiraksha.com/';
  
  // Get wallet address from user metadata or app_metadata
  const walletAddress = user.app_metadata?.wallet_address || 
                       user.user_metadata?.wallet_address || 
                       '0xFd2Af06A9a8A51B867f8520677C73E38255b7cBD'; // Default
  
  context.idToken[namespace + 'wallet_address'] = walletAddress;
  context.accessToken[namespace + 'wallet_address'] = walletAddress;
  
  // Add roles
  context.idToken[namespace + 'roles'] = user.app_metadata?.roles || ['consumer'];
  context.accessToken[namespace + 'roles'] = user.app_metadata?.roles || ['consumer'];
  
  callback(null, user, context);
}
```

## Testing

### Test Auth0 Authentication

```bash
# Get Auth0 access token
curl -X POST https://dev-rmy0t3cdrgia2obo.us.auth0.com/oauth/token \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "cSLOSm4FTUPRpQQO3oSd3nJWJCcRx4jx",
    "client_secret": "SL_UScqkxKU_UDjMDJnOVvdxUYeC0sTLrUjCVsTrtI6Kbk6wWujVc9q9QF4QpFji",
    "audience": "cSLOSm4FTUPRpQQO3oSd3nJWJCcRx4jx",
    "grant_type": "client_credentials"
  }'

# Use token in API requests
curl -X GET http://localhost:3000/api/v1/batches \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Integration Details

### Authentication Flow

1. **Client sends Auth0 token** → Backend verifies with Auth0 JWKS
2. **Token verified** → Extract user info (sub, email, wallet_address)
3. **User lookup/create** → Find existing user or create new from Auth0 data
4. **Request authorized** → User attached to request object

### User Creation

When a user logs in with Auth0 for the first time:
- User record is automatically created in MongoDB
- Auth0 `sub` (subject) is stored for future lookups
- Wallet address from token is saved to user record
- Default role: `consumer` (can be customized via Auth0 rules)

### Fallback Behavior

If Auth0 verification fails, the system automatically falls back to local JWT verification, ensuring backward compatibility.

## Security Notes

⚠️ **Important**: Never commit `.env` file with secrets to version control.

The Auth0 client secret should be:
- Stored securely in environment variables
- Not exposed in frontend code
- Rotated periodically

## Polygon Network

The system is configured to use Polygon mainnet. To deploy contracts:

1. Get MATIC tokens for gas fees
2. Deploy contracts using Hardhat or Remix
3. Update contract addresses in `.env`
4. Test with your wallet address: `0xFd2Af06A9a8A51B867f8520677C73E38255b7cBD`

