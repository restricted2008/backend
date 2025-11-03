# API Versioning & Deprecation Guidelines

## Versioning Strategy

The KrishiRaksha API uses URL-based versioning:
- Current version: `/api/v1`
- Future versions: `/api/v2`, `/api/v3`, etc.

## Version Lifecycle

### 1. Current Version (v1)
- All active endpoints are available
- Full feature support
- Regular updates and improvements

### 2. Deprecation Process

When an endpoint or feature is deprecated:

1. **Deprecation Announcement**: Minimum 3 months notice via:
   - API documentation updates
   - Response headers: `X-API-Deprecated: true`
   - Deprecation date in response: `X-API-Deprecation-Date: 2024-04-01`
   - Warning message in response body

2. **Deprecation Period**: 3-6 months where:
   - Endpoint remains functional
   - Deprecation warnings in responses
   - Documentation updated with migration guide

3. **Removal**: After deprecation period:
   - Endpoint returns `410 Gone`
   - Redirect to new endpoint if applicable
   - Support for migration

## Response Headers

All API responses include versioning headers:

```
X-API-Version: v1
X-API-Deprecated: false
X-API-Deprecation-Date: (if deprecated)
X-API-Sunset-Date: (removal date)
```

## Deprecation Example

### Deprecated Endpoint Response

```json
{
  "success": true,
  "code": "SUCCESS",
  "message": "Data retrieved successfully",
  "warning": {
    "deprecated": true,
    "message": "This endpoint is deprecated and will be removed on 2024-04-01",
    "migration": {
      "newEndpoint": "/api/v2/batches",
      "guide": "https://docs.krishiraksha.com/migration/v1-to-v2"
    }
  },
  "data": { ... }
}
```

HTTP Headers:
```
X-API-Deprecated: true
X-API-Deprecation-Date: 2024-01-01
X-API-Sunset-Date: 2024-04-01
```

## Forward Compatibility

### Guidelines for Clients

1. **Always check `X-API-Version` header**
2. **Handle deprecation warnings gracefully**
3. **Plan migrations during deprecation period**
4. **Don't hardcode version numbers**
5. **Use feature flags for new versions**

### Guidelines for API Changes

1. **Breaking Changes**: Require new version
2. **Non-Breaking Changes**: Can be added to current version
3. **Additive Changes**: Add new fields/endpoints without breaking existing ones

## Breaking Changes That Require New Version

- Removing endpoints
- Changing request/response structure
- Changing authentication mechanisms
- Changing error codes
- Removing required fields

## Non-Breaking Changes (Can Update Current Version)

- Adding new optional fields
- Adding new endpoints
- Expanding enum values
- Adding new optional query parameters
- Adding response fields

## Migration Guide Template

When migrating from v1 to v2:

1. **Review Changes**: List all breaking changes
2. **Update Code**: Modify client code for new structure
3. **Test**: Thoroughly test against new version
4. **Deploy**: Switch to new version
5. **Monitor**: Watch for errors/issues

## Version History

### v1 (Current)
- Initial release
- All core features
- Status: Active

### v2 (Planned)
- Enhanced batch tracking
- Improved offline sync
- Status: Planning

## Contact

For version-related questions: api-versioning@krishiraksha.com

