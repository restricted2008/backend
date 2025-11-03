# Offline Sync Documentation

## Overview

KrishiRaksha supports offline-first operations for farmers, distributors, and retailers working in areas with unreliable internet connectivity. The sync system handles conflict resolution, idempotency, and deduplication.

## Architecture

### Components

1. **Sync Queue**: Stores pending operations per device
2. **Redis Cache**: Tracks processed operations (idempotency)
3. **Conflict Detection**: Version-based optimistic locking
4. **Event Merging**: Server-side event application

## Conflict Resolution Logic

### Version-Based Optimistic Locking

Each batch has a `version` field that increments on updates:

```javascript
// Client sends update with version
{
  "batchId": "BATCH-123",
  "status": "in_transit",
  "version": 5  // Client's last known version
}

// Server checks version
if (batch.version !== clientVersion) {
  // Conflict detected!
  return {
    code: 'VERSION_CONFLICT',
    serverVersion: batch,
    mergeSuggestion: 'Refresh and reapply changes'
  };
}

// No conflict - apply update
batch.version += 1;
```

### Conflict Types

1. **Version Conflict**: Client and server versions differ
2. **Duplicate Operation**: Same operation processed twice (idempotency)
3. **Merge Conflicts**: Conflicting updates to same resource

### Resolution Strategies

#### Strategy 1: Last-Write-Wins (LWW)
- Server timestamp determines winner
- Simpler but may lose data

#### Strategy 2: Client-Wins (Current Implementation)
- Client changes take precedence
- Requires user confirmation for conflicts

#### Strategy 3: Three-Way Merge (Future)
- Compare client, server, and common ancestor
- Automatically merge non-conflicting changes
- Manual resolution for conflicts

## Idempotency

### Operation IDs

Each operation has a unique `opId`:

```javascript
{
  "deviceId": "device-123",
  "operations": [
    {
      "opId": "op-unique-id-123",  // Unique per operation
      "method": "POST",
      "path": "/batches",
      "body": { ... },
      "clientTimestamp": "2024-01-15T10:00:00Z"
    }
  ]
}
```

### Deduplication

Redis tracks processed operations:
- Key: `sync:op:{opId}`
- TTL: 24 hours
- Prevents duplicate processing

### Idempotency Guarantees

- Same `opId` processed only once
- Subsequent requests return success without re-applying
- 24-hour deduplication window

## Sync Flow

### 1. Push Offline Operations

**Endpoint:** `POST /api/v1/sync/push`

**Request:**
```json
{
  "deviceId": "device-123",
  "operations": [
    {
      "opId": "op-1",
      "method": "POST",
      "path": "/batches",
      "body": {
        "produceType": "wheat",
        "quantity": 100
      },
      "clientTimestamp": "2024-01-15T10:00:00Z"
    }
  ],
  "lastSyncAt": "2024-01-15T09:00:00Z"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "applied": ["op-1"],
    "conflicts": [],
    "serverTime": "2024-01-15T10:05:00Z"
  }
}
```

### 2. Pull Server Events

**Endpoint:** `GET /api/v1/sync/pull?deviceId=device-123&since=2024-01-15T00:00:00Z`

**Response:**
```json
{
  "success": true,
  "data": {
    "events": [
      {
        "type": "batch_updated",
        "resource": "batch",
        "resourceId": "batch-id-123",
        "data": { ... },
        "timestamp": "2024-01-15T10:00:00Z"
      }
    ],
    "serverTime": "2024-01-15T10:05:00Z"
  }
}
```

## Conflict Resolution Example

### Scenario: Client and Server Both Update Batch

1. **Client (offline)**: Updates batch status to "in_transit" (version 5)
2. **Server**: Admin updates batch status to "stored" (version 6)
3. **Client syncs**: Conflict detected

**Conflict Response:**
```json
{
  "applied": [],
  "conflicts": [
    {
      "opId": "op-1",
      "status": "conflict",
      "serverVersion": {
        "batchId": "BATCH-123",
        "status": "stored",
        "version": 6
      },
      "clientVersion": {
        "status": "in_transit",
        "version": 5
      },
      "mergeSuggestion": "Refresh and reapply changes"
    }
  ]
}
```

**Client Resolution:**
- Fetch latest server version
- Show conflict to user
- Allow user to choose: keep client changes, use server changes, or merge

## Batch Event Merges

### Automatic Merges

Non-conflicting fields are merged automatically:
- Client updates `location`
- Server updates `metadata`
- Result: Both updates applied

### Manual Merges Required

Conflicting updates require user intervention:
- Client and server both update `status`
- User must choose which to keep

## Deduplication Logic

### Operation Tracking

```javascript
// Check if operation already processed
const seen = await redis.get(`sync:op:${op.opId}`);
if (seen) {
  // Already processed - return success without re-applying
  return { applied: [op.opId] };
}

// Process operation
await applyOperation(op);

// Mark as processed
await redis.setEx(`sync:op:${op.opId}`, 86400, '1');
```

## Sync Window

Default sync window: 30 days

- Operations older than 30 days are rejected
- Prevents replay attacks
- Configurable via `OFFLINE_SYNC_WINDOW_DAYS`

## Testing

### Test Cases

1. ✅ Duplicate operation → Idempotency check
2. ✅ Version conflict → Conflict detection
3. ✅ Event merge → Non-conflicting updates
4. ✅ Sync window → Old operations rejected
5. ✅ Multiple devices → Per-device sync queues

### Example Test

```javascript
describe('Offline Sync', () => {
  it('should handle duplicate operations idempotently', async () => {
    const op = { opId: 'op-123', method: 'POST', path: '/batches', body: {...} };
    
    // First request
    const res1 = await syncPush(deviceId, [op]);
    expect(res1.applied).toContain('op-123');
    
    // Duplicate request
    const res2 = await syncPush(deviceId, [op]);
    expect(res2.applied).toContain('op-123');
    // Should not create duplicate batch
  });

  it('should detect version conflicts', async () => {
    const batch = await createBatch();
    batch.version = 5;
    await batch.save();
    
    const op = {
      opId: 'op-456',
      method: 'PATCH',
      path: `/batches/${batch._id}`,
      body: { status: 'in_transit', version: 4 }
    };
    
    const result = await syncPush(deviceId, [op]);
    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0].code).toBe('VERSION_CONFLICT');
  });
});
```

## Best Practices

1. **Generate Unique Op IDs**: Use UUIDs for `opId`
2. **Include Timestamps**: Always include `clientTimestamp`
3. **Handle Conflicts Gracefully**: Show conflicts to users
4. **Sync Regularly**: Pull server events frequently when online
5. **Queue Operations**: Queue operations when offline, sync when online

## Error Handling

### Sync Errors

- Network errors → Retry with exponential backoff
- Conflict errors → Show to user for resolution
- Validation errors → Return to client for correction
- Server errors → Log and retry later

## Support

For sync issues: sync@krishiraksha.com

