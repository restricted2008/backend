# RBAC (Role-Based Access Control) Documentation

## Overview

KrishiRaksha uses role-based access control to manage permissions across different user types in the agricultural supply chain.

## Roles

The system supports five roles:

1. **farmer** - Primary producers of agricultural goods
2. **distributor** - Middlemen who move produce between farmers and retailers
3. **retailer** - Sellers who interact with consumers
4. **consumer** - End users who purchase and review products
5. **admin** - System administrators with full access

## Route-to-Role Mapping

### Authentication Routes (`/api/v1/auth`)

| Route | Method | Allowed Roles | Notes |
|-------|--------|--------------|-------|
| `/register` | POST | All (public) | Anyone can register |
| `/login` | POST | All (public) | Public endpoint |
| `/verify-otp` | POST | All (public) | Optional OTP verification |
| `/token/refresh` | POST | All | Authenticated users |
| `/logout` | POST | All | Authenticated users |

### Batch Routes (`/api/v1/batches`)

| Route | Method | Allowed Roles | Notes |
|-------|--------|--------------|-------|
| `/` | POST | farmer | Create new batch |
| `/` | GET | farmer, distributor, retailer, admin | List batches (own batches for farmers) |
| `/:batchId` | GET | All | View batch details |
| `/:batchId/status` | PATCH | farmer, distributor, retailer, admin | Update status (role-based status transitions) |
| `/:batchId/generate-qr` | POST | farmer, admin | Generate QR code |
| `/:batchId/scan` | POST | All (optional auth) | Scan batch QR (consumers can scan without auth) |

### Review Routes (`/api/v1/reviews`)

| Route | Method | Allowed Roles | Notes |
|-------|--------|--------------|-------|
| `/` | POST | consumer, retailer | Submit review |
| `/batch/:batchId` | GET | All | Get batch reviews |
| `/user/:userId` | GET | consumer (own), admin | View user's reviews |
| `/:reviewId` | DELETE | consumer (own), admin | Delete review |

### Fraud Routes (`/api/v1/fraud`)

| Route | Method | Allowed Roles | Notes |
|-------|--------|--------------|-------|
| `/flag` | POST | All (authenticated) | Flag fraud |
| `/flags` | GET | admin | View all fraud flags |
| `/flags/:flagId` | PATCH | admin | Update fraud flag status |

### Admin Routes (`/api/v1/admin`)

| Route | Method | Allowed Roles | Notes |
|-------|--------|--------------|-------|
| `/overview` | GET | admin | Dashboard overview |
| `/fraud-alerts` | GET | admin | Fraud alerts |
| `/activity-logs` | GET | admin | Batch activity logs |
| `/user-summaries` | GET | admin | User summaries |
| `/fraud-triggers` | GET | admin | Fraud detection triggers |
| `/blacklist/user/:id` | POST | admin | Blacklist user |
| `/blacklist/batch/:id` | POST | admin | Blacklist batch |

### Wallet Routes (`/api/v1/wallet`)

| Route | Method | Allowed Roles | Notes |
|-------|--------|--------------|-------|
| `/:userId` | GET | User (own), admin | Get wallet balance |
| `/:userId/request-payout` | POST | farmer (own), admin | Request payout |
| `/complete-payout` | POST | admin | Complete payout |

### Upload Routes (`/api/v1/uploads`)

| Route | Method | Allowed Roles | Notes |
|-------|--------|--------------|-------|
| `/` | POST | All (authenticated) | Upload single file |
| `/multiple` | POST | All (authenticated) | Upload multiple files |

### Sync Routes (`/api/v1/sync`)

| Route | Method | Allowed Roles | Notes |
|-------|--------|--------------|-------|
| `/push` | POST | farmer, distributor, retailer | Push offline operations |
| `/pull` | GET | farmer, distributor, retailer | Pull server events |

### Webhook Routes (`/api/v1/webhooks`)

| Route | Method | Allowed Roles | Notes |
|-------|--------|--------------|-------|
| `/blockchain/signed` | POST | External (with webhook secret) | Blockchain webhook |

## RBAC Middleware

### Usage in Routes

```javascript
import { authenticate, authorize } from '../middlewares/auth.js';

// Single role
router.get('/admin-only', authenticate, authorize('admin'), controller.handler);

// Multiple roles
router.post('/batch', authenticate, authorize('farmer', 'admin'), controller.handler);

// Optional auth (public with optional user context)
router.get('/public', optionalAuth, controller.handler);
```

### Middleware Functions

1. **`authenticate`**: Verifies JWT token and loads user
2. **`authorize(...roles)`**: Checks if user has one of the required roles
3. **`optionalAuth`**: Optionally loads user if token provided

## Testing RBAC

### Test Cases to Cover

1. ✅ Unauthenticated access → 401 Unauthorized
2. ✅ Authenticated but wrong role → 403 Forbidden
3. ✅ Authenticated with correct role → 200 OK
4. ✅ Multiple roles → Access granted if user has any required role
5. ✅ Admin access → Admin can access all routes
6. ✅ Own resource access → Users can access their own resources
7. ✅ Cross-user access → Blocked unless admin

### Example Test

```javascript
describe('RBAC Tests', () => {
  it('should block consumer from creating batch', async () => {
    const consumerToken = await getConsumerToken();
    const response = await request(app)
      .post('/api/v1/batches')
      .set('Authorization', `Bearer ${consumerToken}`)
      .send(batchData);
    
    expect(response.status).toBe(403);
    expect(response.body.code).toBe('FORBIDDEN');
  });

  it('should allow farmer to create batch', async () => {
    const farmerToken = await getFarmerToken();
    const response = await request(app)
      .post('/api/v1/batches')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send(batchData);
    
    expect(response.status).toBe(201);
  });
});
```

## Best Practices

1. **Principle of Least Privilege**: Grant minimum required permissions
2. **Role Hierarchy**: Admin > Specific Roles > Public
3. **Resource Ownership**: Users can access their own resources
4. **Audit Logging**: Log all access attempts for security
5. **Regular Reviews**: Periodically review and update permissions

## Security Considerations

- Never expose role logic in client-side code
- Validate roles server-side only
- Use JWT with signed tokens
- Implement rate limiting per role
- Monitor for privilege escalation attempts

## Support

For RBAC questions: security@krishiraksha.com

