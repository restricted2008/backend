# Smart Contracts

This directory contains the KrishiRaksha smart contracts for blockchain integration.

## Contracts

### 1. KrishiRaksha.sol
Main comprehensive contract with:
- Batch registration and tracking
- Quality certificates
- Price transparency
- Payout system
- Role-based access control

### 2. BatchTraceability.sol
Lightweight contract for:
- Anchoring batch data hashes
- Hash verification
- Simple batch existence checks

### 3. KrishiSetu.sol
Alternative contract with:
- Lot management
- History tracking
- Event-based architecture

## Deployment

### Prerequisites

- Node.js 20+
- Hardhat or Truffle
- Ethereum wallet with testnet/mainnet funds

### Using Hardhat

1. Install Hardhat:
```bash
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
```

2. Create `hardhat.config.js`:
```javascript
require("@nomicfoundation/hardhat-toolbox");

module.exports = {
  solidity: "0.8.20",
  networks: {
    localhost: {
      url: "http://127.0.0.1:8545"
    },
    sepolia: {
      url: `https://sepolia.infura.io/v3/${process.env.INFURA_API_KEY}`,
      accounts: [process.env.PRIVATE_KEY]
    }
  }
};
```

3. Deploy:
```bash
npx hardhat compile
npx hardhat run scripts/deploy.js --network localhost
```

### Contract Addresses

After deployment, update your `.env` file:

```env
KRISHIRAKSHA_CONTRACT_ADDRESS=0x...
BATCH_TRACEABILITY_CONTRACT_ADDRESS=0x...
KRISHISETU_CONTRACT_ADDRESS=0x...
```

## ABI Generation

After compilation, ABIs will be in `artifacts/` directory. The backend uses minimal ABIs defined in `src/config/blockchain.js`.

For full ABIs, extract from:
- `artifacts/contracts/KrishiRaksha.sol/KrishiRaksha.json`
- `artifacts/contracts/BatchTraceability.sol/BatchTraceability.json`
- `artifacts/contracts/KrishiSetu.sol/KrishiSetu.json`

