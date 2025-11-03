# Blockchain Setup Guide

## Quick Setup

### 1. Environment Configuration

Add to `KrishiRaksha-Backend-main/.env`:

```env
# Blockchain Configuration
BLOCKCHAIN_RPC_URL=http://localhost:8545
BLOCKCHAIN_NETWORK=localhost
BLOCKCHAIN_PRIVATE_KEY=0x...your_private_key_here

# Contract Addresses (set after deployment)
KRISHIRAKSHA_CONTRACT_ADDRESS=
BATCH_TRACEABILITY_CONTRACT_ADDRESS=
KRISHISETU_CONTRACT_ADDRESS=

# Optional: For testnet/mainnet
INFURA_API_KEY=your_infura_key
```

### 2. Deploy Contracts

#### Option A: Local Development (Hardhat)

```bash
cd KrishiRaksha-Backend-main

# Install Hardhat
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox

# Initialize Hardhat
npx hardhat init

# Compile contracts
npx hardhat compile

# Start local node
npx hardhat node

# In another terminal, deploy
npx hardhat run scripts/deploy.js --network localhost
```

#### Option B: Remix IDE (Easiest)

1. Go to https://remix.ethereum.org
2. Upload contracts from `contracts/` folder
3. Compile contracts
4. Deploy to local/remote network
5. Copy contract addresses to `.env`

### 3. Update Environment

After deployment, update `.env`:
```env
KRISHIRAKSHA_CONTRACT_ADDRESS=0x...deployed_address...
```

### 4. Restart Backend

```bash
npm run dev
```

Check logs for: `Blockchain initialized - Network: localhost`

## Testing

### Create a Batch

```bash
POST /api/v1/batches
Authorization: Bearer <token>
{
  "produceType": "tomato",
  "variety": "Roma",
  "quantity": 100,
  "unit": "kg",
  "harvestDate": "2024-01-15",
  "location": { "lat": 19.0760, "lng": 72.8777, "address": "Mumbai" }
}
```

Response will include `blockchainAnchored` field with transaction hash if successful.

### Query Blockchain

```bash
# Get blockchain status
GET /api/v1/blockchain/status

# Get batch from blockchain
GET /api/v1/blockchain/batch/:onChainBatchId

# Verify hash
POST /api/v1/blockchain/batch/:batchId/verify
{ "dataHash": "sha256_hash" }
```

## Features Integrated

✅ Automatic batch registration on creation
✅ Hash verification
✅ Status synchronization (finalization)
✅ Non-blocking - continues if blockchain unavailable
✅ Fallback to lightweight anchoring

## Network Options

- **localhost**: `http://localhost:8545` (Ganache/Hardhat)
- **sepolia**: Ethereum testnet
- **polygon**: Polygon network
- **custom**: Any EVM network via RPC URL

## Troubleshooting

**Blockchain not initializing?**
- Check `.env` file exists and has correct variables
- Verify RPC URL is accessible
- Ensure private key format (starts with `0x`)

**Transactions failing?**
- Check wallet has balance
- Verify contract addresses match deployment network
- Check network configuration

**Contracts not found?**
- Deploy contracts first
- Update contract addresses in `.env`
- Restart backend server

