# Smart Contract Integration Guide

This guide describes how to integrate the KrishiRaksha backend with smart contracts for blockchain anchoring of batch QR codes.

## Overview

The backend generates QR code payloads that need to be signed by a smart contract. Once signed, the smart contract team calls a webhook to update the batch with blockchain anchor data.

## Integration Flow

### 1. Generate QR Signing Request

**Endpoint:** `POST /api/v1/batches/:batchId/generate-qr`

**Request:**
```bash
POST /api/v1/batches/BATCH-123/generate-qr
Authorization: Bearer <accessToken>
```

**Response:**
```json
{
  "success": true,
  "code": "QR_GENERATED",
  "message": "QR code generated",
  "data": {
    "qrSigningRequestId": "QR-REQ-abc123def456",
    "payload": {
      "batchId": "BATCH-123",
      "ownerId": "user-id-123",
      "produceType": "wheat",
      "quantity": 100,
      "unit": "kg",
      "harvestDate": "2024-01-15T10:00:00Z",
      "location": {
        "lat": 28.6139,
        "lng": 77.2090
      },
      "timestamp": "2024-01-20T12:00:00Z"
    },
    "canonicalPayload": "batchId=BATCH-123&ownerId=user-id-123&produceType=wheat&quantity=100&unit=kg&harvestDate=2024-01-15T10:00:00Z&lat=28.6139&lng=77.2090&timestamp=2024-01-20T12:00:00Z",
    "payloadHash": "0xabc123..."
  }
}
```

### 2. Sign Payload (Smart Contract Team)

Your smart contract should:
1. Take the canonical payload or payloadHash
2. Sign it using your private key/smart contract
3. Generate a transaction hash
4. Call the webhook endpoint (see below)

**Example Solidity Function:**
```solidity
function signBatchQR(
    string memory batchId,
    bytes32 payloadHash,
    uint256 timestamp
) public returns (bytes32) {
    // Your signing logic
    bytes32 signature = keccak256(abi.encodePacked(batchId, payloadHash, timestamp));
    // Store in contract
    // Return signature
    return signature;
}
```

### 3. Call Webhook with Signature

**Endpoint:** `POST /api/v1/webhooks/blockchain/signed`

**Request:**
```json
{
  "qrSigningRequestId": "QR-REQ-abc123def456",
  "signature": "0x1234567890abcdef...",
  "txHash": "0xabcdef1234567890...",
  "network": "ethereum",
  "blockNumber": 12345678,
  "blockTimestamp": "2024-01-20T12:05:00Z"
}
```

**Response:**
```json
{
  "success": true,
  "code": "WEBHOOK_PROCESSED",
  "message": "Webhook processed successfully"
}
```

## Payload Format

The canonical payload is a URL-encoded string of key-value pairs:
```
batchId=<batchId>&ownerId=<ownerId>&produceType=<type>&quantity=<qty>&unit=<unit>&harvestDate=<iso-date>&lat=<lat>&lng=<lng>&timestamp=<iso-timestamp>
```

All values are URL-encoded. The order of keys matters for consistency.

## Error Handling

### Invalid Request ID
```json
{
  "success": false,
  "code": "INVALID_REQUEST_ID",
  "message": "QR signing request not found"
}
```

### Already Signed
```json
{
  "success": false,
  "code": "ALREADY_SIGNED",
  "message": "This QR code has already been signed"
}
```

### Batch Not Found
```json
{
  "success": false,
  "code": "BATCH_NOT_FOUND",
  "message": "Batch not found"
}
```

## Mock Adapter for Testing

For testing without a live smart contract, you can use this mock adapter:

```javascript
// Mock adapter example
async function mockSignQR(qrSigningRequestId, payloadHash) {
  // Simulate signing delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  const mockSignature = `0x${Buffer.from(payloadHash).toString('hex')}`;
  const mockTxHash = `0x${crypto.randomBytes(32).toString('hex')}`;
  
  // Call webhook
  const response = await fetch('http://localhost:3000/api/v1/webhooks/blockchain/signed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      qrSigningRequestId,
      signature: mockSignature,
      txHash: mockTxHash,
      network: 'testnet',
      blockNumber: Math.floor(Math.random() * 1000000),
      blockTimestamp: new Date().toISOString(),
    }),
  });
  
  return response.json();
}
```

## Sample Requests

### cURL Example
```bash
# Generate QR request
curl -X POST http://localhost:3000/api/v1/batches/BATCH-123/generate-qr \
  -H "Authorization: Bearer <token>"

# Call webhook (from smart contract)
curl -X POST http://localhost:3000/api/v1/webhooks/blockchain/signed \
  -H "Content-Type: application/json" \
  -d '{
    "qrSigningRequestId": "QR-REQ-abc123def456",
    "signature": "0x1234...",
    "txHash": "0xabcd...",
    "network": "ethereum"
  }'
```

## Security Considerations

1. **Webhook Authentication**: Implement webhook secret verification in production
2. **Idempotency**: The webhook is idempotent - calling it multiple times with the same signature is safe
3. **Timestamp Validation**: Validate that timestamps are within acceptable range
4. **Network Validation**: Ensure the network matches your expected blockchain

## Testing Checklist

- [ ] Generate QR request and receive valid payload
- [ ] Sign payload using smart contract
- [ ] Call webhook with valid signature
- [ ] Verify batch is updated with blockchain anchor data
- [ ] Handle error cases (invalid request ID, already signed, etc.)
- [ ] Test idempotency (calling webhook multiple times)

## Support

For issues or questions, contact: blockchain@krishiraksha.com

