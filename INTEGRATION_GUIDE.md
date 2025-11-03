# Integration Guide

This guide helps you integrate the KrishiRaksha backend with the frontend application.

## Frontend Configuration

Update your frontend `.env` or `vite.config.js`:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

## API Contract Matching

The backend uses `/api/v1` as the base path. Ensure your frontend API service uses this base:

```javascript
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';
```

## Authentication Flow

1. **Register User:**
   ```javascript
   POST /api/v1/auth/register
   {
     "name": "Farmer John",
     "phone": "+911234567890",
     "password": "password123",
     "role": "farmer"
   }
   ```

2. **Login:**
   ```javascript
   POST /api/v1/auth/login
   {
     "phone": "+911234567890",
     "password": "password123"
   }
   // Returns: { user, accessToken, refreshToken }
   ```

3. **Use Token:**
   ```javascript
   Authorization: Bearer <accessToken>
   ```

## Response Format

The backend returns responses in this format:

```json
{
  "success": true,
  "code": "SUCCESS",
  "message": "Operation successful",
  "data": { ... }
}
```

**Error Format:**
```json
{
  "success": false,
  "code": "ERROR_CODE",
  "message": "Error message",
  "details": { ... }
}
```

## Offline Sync Integration

### Push Operations

When the frontend comes online after being offline:

```javascript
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

// Response:
{
  "success": true,
  "data": {
    "applied": ["op-1"],
    "conflicts": [],
    "serverTime": "2024-01-15T10:05:00Z"
  }
}
```

### Pull Events

```javascript
GET /api/v1/sync/pull?deviceId=device-123&since=2024-01-15T00:00:00Z

// Response:
{
  "success": true,
  "data": {
    "events": [...],
    "serverTime": "2024-01-15T10:05:00Z"
  }
}
```

## QR Code Flow

1. **Create Batch** (returns batch with ID)
2. **Generate QR Payload:**
   ```javascript
   POST /api/v1/batches/:batchId/generate-qr
   // Returns: { qrSigningRequestId, payload, payloadHash }
   ```
3. **Smart contract team signs payload** (external process)
4. **Webhook called:**
   ```javascript
   POST /api/v1/webhooks/blockchain/signed
   {
     "qrSigningRequestId": "QR-REQ-...",
     "signature": "...",
     "txHash": "0x...",
     "network": "ethereum"
   }
   ```
5. **Consumer scans:**
   ```javascript
   POST /api/v1/batches/:batchId/scan
   // Returns provenance data
   ```

## Testing Integration

1. Start backend: `npm run dev`
2. Start frontend: `cd ../KrishiRaksha-Frontend && npm run dev`
3. Test auth flow in frontend
4. Test batch creation
5. Test offline sync

## Common Issues

### CORS Errors
- Ensure `CORS_ORIGIN` in backend `.env` includes frontend URL
- Default: `http://localhost:5173,http://localhost:3000`

### Authentication Errors
- Check token expiry (15 minutes default)
- Use refresh token endpoint to get new access token
- Ensure `Authorization: Bearer <token>` header is set

### Sync Conflicts
- Backend uses optimistic locking with `version` field
- On conflict, client should refresh and reapply changes
- Check `conflicts` array in sync push response

## Demo Flow

1. Register as farmer
2. Create batch
3. Generate QR payload
4. Simulate blockchain webhook (use Postman)
5. Scan batch as consumer
6. View admin dashboard

See `postman_collection.json` for complete API examples.

