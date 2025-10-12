# API Documentation

## Base URL
Development: `http://localhost:3001/api`
Production: `https://your-domain.com/api`

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## Response Format

All API responses follow this structure:
```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully",
  "timestamp": "2023-10-12T10:00:00.000Z"
}
```

Error responses:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description"
  },
  "timestamp": "2023-10-12T10:00:00.000Z"
}
```

## Endpoints

### Authentication

#### Register User
```http
POST /auth/register
```

**Body:**
```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "securepassword123",
  "userType": "citizen",
  "profile": {
    "firstName": "John",
    "lastName": "Doe",
    "location": {
      "state": "Telangana",
      "city": "Hyderabad"
    }
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": { /* user object */ },
    "token": "jwt-token",
    "refreshToken": "refresh-token"
  }
}
```

#### Login
```http
POST /auth/login
```

**Body:**
```json
{
  "email": "john@example.com",
  "password": "securepassword123"
}
```

#### Refresh Token
```http
POST /auth/refresh
```

**Body:**
```json
{
  "refreshToken": "refresh-token"
}
```

#### Logout
```http
POST /auth/logout
```

### User Management

#### Get Current User
```http
GET /users/me
```

#### Update Profile
```http
PUT /users/me
```

**Body:**
```json
{
  "profile": {
    "firstName": "John",
    "lastName": "Doe Updated",
    "bio": "Updated bio"
  }
}
```

#### Get All Users (Admin Only)
```http
GET /users?page=1&limit=10&userType=citizen
```

### Reports

#### Submit Report
```http
POST /reports
```

**Body:**
```json
{
  "targetAccount": {
    "twitterHandle": "@suspicious_account",
    "twitterUserId": "123456789"
  },
  "reportDetails": {
    "category": "misinformation",
    "description": "Spreading false information about elections",
    "urgencyLevel": "high",
    "evidence": [
      {
        "type": "tweet",
        "url": "https://twitter.com/suspicious_account/status/123",
        "description": "Tweet containing false claims"
      }
    ]
  },
  "geolocation": {
    "state": "Telangana",
    "city": "Hyderabad"
  }
}
```

#### Get Reports
```http
GET /reports?page=1&limit=10&status=submitted&category=misinformation
```

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 50)
- `status`: Filter by status
- `category`: Filter by category
- `urgencyLevel`: Filter by urgency level
- `startDate`: Filter reports after this date
- `endDate`: Filter reports before this date

#### Get Report by ID
```http
GET /reports/:reportId
```

#### Update Report Status (Reviewers Only)
```http
PUT /reports/:reportId/status
```

**Body:**
```json
{
  "status": "under_review",
  "assignedReviewer": "reviewer-user-id",
  "notes": "Starting review process"
}
```

### Classifications

#### Get Classifications
```http
GET /classifications?reportId=RPT-123&page=1&limit=10
```

#### Get Classification by ID
```http
GET /classifications/:classificationId
```

#### Update Classification Review
```http
PUT /classifications/:classificationId/review
```

**Body:**
```json
{
  "reviewDecision": "confirm_automated",
  "finalClassification": {
    "category": "misinformation",
    "riskLevel": "high",
    "reasoning": "Content spreads verifiably false information"
  },
  "reviewNotes": "Confirmed through fact-checking sources"
}
```

### Analytics & Dashboard

#### Get Dashboard Overview
```http
GET /analytics/dashboard
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalReports": 1250,
    "pendingReports": 45,
    "todayReports": 23,
    "reportsByCategory": {
      "misinformation": 450,
      "hate_speech": 200,
      "spam": 150
    },
    "reportsByState": {
      "Telangana": 650,
      "Andhra Pradesh": 600
    },
    "avgProcessingTime": 2.5,
    "systemHealth": "good"
  }
}
```

#### Get Report Trends
```http
GET /analytics/trends?period=7d&groupBy=day
```

**Query Parameters:**
- `period`: Time period (1d, 7d, 30d, 90d)
- `groupBy`: Group data by (hour, day, week, month)

#### Get Classification Statistics
```http
GET /analytics/classifications?period=30d
```

### Twitter Integration

#### Fetch Twitter Account Details
```http
GET /twitter/account/:twitterHandle
```

#### Archive Tweet
```http
POST /twitter/archive
```

**Body:**
```json
{
  "tweetId": "1234567890123456789",
  "reportId": "RPT-123"
}
```

### Fact-Checking

#### Submit for External Fact Check
```http
POST /factcheck/external
```

**Body:**
```json
{
  "classificationId": "CLS-123",
  "sources": ["snopes", "politifact"],
  "contentText": "Text to be fact-checked"
}
```

#### Get Fact Check Results
```http
GET /factcheck/results/:classificationId
```

### Audit Logs

#### Get Audit Logs (Admin Only)
```http
GET /audit?page=1&limit=50&actionType=report_submission&userId=user123
```

**Query Parameters:**
- `page`: Page number
- `limit`: Items per page
- `actionType`: Filter by action type
- `userId`: Filter by user ID
- `startDate`: Filter logs after this date
- `endDate`: Filter logs before this date
- `accessLevel`: Filter by access level

#### Export Audit Logs (Admin Only)
```http
GET /audit/export?format=csv&startDate=2023-01-01&endDate=2023-12-31
```

### Admin Operations

#### Get System Statistics
```http
GET /admin/stats
```

#### Update User Permissions
```http
PUT /admin/users/:userId/permissions
```

**Body:**
```json
{
  "permissions": ["submit_reports", "review_content", "access_analytics"]
}
```

#### Bulk Status Update
```http
PUT /admin/reports/bulk-update
```

**Body:**
```json
{
  "reportIds": ["RPT-123", "RPT-456"],
  "status": "dismissed",
  "reason": "Insufficient evidence"
}
```

## Error Codes

| Code | Description |
|------|-------------|
| `AUTH_REQUIRED` | Authentication required |
| `INVALID_TOKEN` | Invalid or expired token |
| `ACCESS_DENIED` | Insufficient permissions |
| `VALIDATION_ERROR` | Request validation failed |
| `NOT_FOUND` | Resource not found |
| `RATE_LIMIT_EXCEEDED` | Too many requests |
| `SERVER_ERROR` | Internal server error |
| `TWITTER_API_ERROR` | Twitter API integration error |
| `NLP_PROCESSING_ERROR` | NLP processing failed |

## Rate Limiting

- **General API**: 100 requests per 15 minutes per IP
- **Authentication**: 5 login attempts per 15 minutes per IP
- **Report submission**: 10 reports per hour per user
- **Twitter API calls**: Subject to Twitter API rate limits

## Webhooks (Future Feature)

### Report Status Updates
```http
POST /webhooks/report-status
```

Notifies external systems when report status changes.

### Classification Completed
```http
POST /webhooks/classification-complete
```

Notifies when automated classification is completed.

## SDK and Client Libraries

### JavaScript/Node.js
```bash
npm install ai-misinformation-reviewer-sdk
```

```javascript
import { MisinformationReviewerAPI } from 'ai-misinformation-reviewer-sdk';

const api = new MisinformationReviewerAPI({
  baseURL: 'http://localhost:3001/api',
  token: 'your-jwt-token'
});

// Submit a report
const report = await api.reports.create({
  targetAccount: { twitterHandle: '@example' },
  reportDetails: { category: 'misinformation', description: '...' }
});
```

### Python (Future)
```bash
pip install ai-misinformation-reviewer-sdk
```

## Testing the API

### Using cURL
```bash
# Register a new user
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123","userType":"citizen"}'

# Submit a report
curl -X POST http://localhost:3001/api/reports \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"targetAccount":{"twitterHandle":"@example"},"reportDetails":{"category":"misinformation","description":"Test report"}}'
```

### Using Postman
A Postman collection is available at `/docs/postman_collection.json` with pre-configured requests for all endpoints.

## Changelog

### v1.0.0 (Current)
- Initial API release
- Basic authentication and authorization
- Report submission and management
- NLP classification pipeline
- Dashboard analytics
- Audit logging

### Planned Features
- Advanced search and filtering
- Real-time notifications via WebSocket
- Bulk operations API
- Advanced analytics endpoints
- Mobile app specific endpoints