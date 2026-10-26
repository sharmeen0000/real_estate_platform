# REST API Specification (API_SPEC.md)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Base URL:** `/api/v1`  
**Standard Format:** JSON (`application/json`)  
**Security Schemes:** Bearer JWT (`Authorization: Bearer <token>`) & Secure Cookie  

---

### 1. Global Conventions & Standards

#### 1.1 Standard Response Envelope
All API endpoints return a predictable JSON envelope:

```typescript
// Successful List / Collection Response
interface ApiListResponse<T> {
  success: true;
  message: string;
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

// Successful Single Entity Response
interface ApiItemResponse<T> {
  success: true;
  message: string;
  data: T;
}

// Error Response
interface ApiErrorResponse {
  success: false;
  message: string;
  error: {
    code: string; // e.g., "VALIDATION_ERROR", "UNAUTHORIZED", "RESOURCE_NOT_FOUND"
    details?: Record<string, string[]>; // Field-specific error map
  };
}
```

#### 1.2 Common HTTP Status Codes
- `200 OK`: Successful read or update.
- `201 Created`: Resource persisted successfully.
- `400 Bad Request`: Validation failure or malformed payload.
- `401 Unauthorized`: Missing, expired, or invalid JWT token.
- `403 Forbidden`: Authenticated user lacks required role.
- `404 Not Found`: Resource does not exist or is unpublished on public routes.
- `429 Too Many Requests`: Rate limiter triggered.
- `500 Internal Server Error`: Server exception (details masked in production).

---

### 2. Public Endpoints (Unauthenticated)

#### 2.1 Search & Filter Properties
- **Method:** `GET`
- **URL:** `/api/v1/public/properties`
- **Purpose:** Public catalog search with multi-faceted filtering and pagination.
- **Query Parameters:**
  | Parameter | Type | Required | Default | Description |
  | :--- | :--- | :--- | :--- | :--- |
  | `purpose` | Enum | No | `FOR_SALE` | `FOR_SALE` or `FOR_RENT` |
  | `category` | String | No | - | Category slug (e.g. `house`, `apartment`, `plot`) |
  | `city` | String | No | - | City name (e.g. `Lahore`, `Islamabad`, `Karachi`) |
  | `area` | String | No | - | Area or society name (e.g. `DHA Phase 6`) |
  | `minPrice` | Number | No | - | Minimum price bound |
  | `maxPrice` | Number | No | - | Maximum price bound |
  | `bedrooms` | Number | No | - | Minimum bedrooms (`1`, `2`, `3`, `4`, `5`) |
  | `bathrooms` | Number | No | - | Minimum bathrooms |
  | `minArea` | Number | No | - | Minimum area size |
  | `maxArea` | Number | No | - | Maximum area size |
  | `areaUnit` | Enum | No | `MARLA` | `MARLA`, `SQFT`, `SQYD`, `KANAL` |
  | `sortBy` | Enum | No | `newest` | `newest`, `price_asc`, `price_desc`, `area_desc` |
  | `page` | Integer | No | `1` | Page number |
  | `limit` | Integer | No | `12` | Results per page (max `48`) |
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Properties retrieved successfully",
    "data": [
      {
        "id": "c71a39f0-29a3-481b-85fa-71a2e9b0b1c2",
        "referenceCode": "PK-10293",
        "slug": "contemporary-luxury-villa-dha-phase-6",
        "title": "Contemporary Luxury Villa in DHA Phase 6",
        "price": "45000000.00",
        "purpose": "FOR_SALE",
        "availabilityStatus": "AVAILABLE",
        "bedrooms": 5,
        "bathrooms": 6,
        "areaSize": "1.00",
        "areaUnit": "KANAL",
        "location": {
          "city": "Lahore",
          "area": "DHA Phase 6",
          "society": "Sector J"
        },
        "category": {
          "name": "House",
          "slug": "house"
        },
        "thumbnail": "https://domain.com/uploads/properties/thumb_1.webp",
        "isFeatured": true,
        "createdAt": "2026-10-18T12:00:00.000Z"
      }
    ],
    "meta": {
      "page": 1,
      "limit": 12,
      "total": 48,
      "totalPages": 4,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
  ```

#### 2.2 Get Property Details by Slug
- **Method:** `GET`
- **URL:** `/api/v1/public/properties/:slug`
- **Purpose:** Retrieve full property specifications for public display.
- **Access Rule:** Returns `404 Not Found` if `publicationStatus != 'PUBLISHED'`.
- **Response `200 OK`:** Returns full object including `images` array (ordered), `amenities` list, `location` coordinates, `virtualTour3dUrl`, and `listingAgent` (name, phone, avatar).

#### 2.3 Featured & Showcase Listings
- **Method:** `GET`
- **URL:** `/api/v1/public/properties/featured`
- **Purpose:** Returns up to 6 featured properties for homepage slider.

#### 2.4 Submit Lead Inquiry
- **Method:** `POST`
- **URL:** `/api/v1/public/leads`
- **Rate Limit:** 5 requests / 15 min per IP.
- **Request Body:**
  ```json
  {
    "propertyId": "c71a39f0-29a3-481b-85fa-71a2e9b0b1c2",
    "fullName": "Hamza Tariq",
    "email": "hamza.tariq@example.com",
    "phone": "+923001234567",
    "message": "I am interested in scheduling a viewing this Saturday morning.",
    "preferredContactMethod": "WHATSAPP",
    "source": "PROPERTY_DETAIL_PAGE"
  }
  ```
- **Validation Rules:**
  - `propertyId`: Optional UUID; if provided, must exist in DB and be published.
  - `fullName`: String, min 2 chars, max 100 chars, sanitized.
  - `email`: Valid RFC email syntax.
  - `phone`: Minimum 10 digits, formatted local or E.164.
  - `message`: String, min 5 chars, max 1000 chars.
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "message": "Inquiry submitted successfully. An agent will contact you shortly.",
    "data": {
      "referenceCode": "LD-84910",
      "createdAt": "2026-10-20T14:30:00.000Z"
    }
  }
  ```

#### 2.5 Request Viewing Appointment
- **Method:** `POST`
- **URL:** `/api/v1/public/appointments`
- **Request Body:**
  ```json
  {
    "propertyId": "c71a39f0-29a3-481b-85fa-71a2e9b0b1c2",
    "fullName": "Ayesha Khan",
    "email": "ayesha.khan@example.com",
    "phone": "+923219876543",
    "scheduledDateTime": "2026-10-25T11:00:00.000Z",
    "appointmentType": "IN_PERSON",
    "notes": "Looking for family residence with 5 beds."
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "message": "Viewing requested. Our team will verify and confirm your slot.",
    "data": {
      "appointmentReference": "APT-40192",
      "status": "REQUESTED"
    }
  }
  ```

#### 2.6 Public Taxonomy Endpoints
- `GET /api/v1/public/locations`: Returns cities with their active property counts and sub-areas.
- `GET /api/v1/public/categories`: Returns residential, commercial, and plot categories with icons.
- `GET /api/v1/public/amenities`: Returns list of available amenities for search filters.

---

### 3. Authentication Endpoints

#### 3.1 Admin Login
- **Method:** `POST`
- **URL:** `/api/v1/auth/login`
- **Rate Limit:** 5 requests / 15 min per IP.
- **Request Body:** `{ "email": "admin@apnaproperty.com", "password": "SecurePassword123!" }`
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Authentication successful",
    "data": {
      "user": {
        "id": "u-101",
        "email": "admin@apnaproperty.com",
        "fullName": "Managing Partner",
        "role": "SUPER_ADMIN"
      },
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```
  *(Refresh token set as `httpOnly; Secure; SameSite=Lax; Path=/api/v1/auth` cookie; only SHA-256 hash is persisted in `refresh_tokens`).*

#### 3.2 Token Refresh, Logout & Profile
- `POST /api/v1/auth/refresh`: Reads `refreshToken` cookie, SHA-256 hashes it, and atomically rotates the token in `refresh_tokens`:
  - **Atomic Rotation:** Revokes current token record and generates a new cryptographically secure refresh token within the same `familyId`.
  - **Reuse Detection:** If an already-revoked refresh token is replayed, the platform flags token theft, revokes all tokens within that `familyId`, clears client cookies, and returns `401 Unauthorized` (`SESSION_REVOKED`).
  - **Active User Enforcement:** Verifies user account is active before issuing a fresh 15-minute access token (`accessToken`).
  - **Safe Error Handling:** Clears client cookie on rejection.
- `POST /api/v1/auth/logout`: Reads `refreshToken` cookie, SHA-256 hashes it, revokes only that specific session record (`isRevoked: true`), and clears the cookie (`Path=/api/v1/auth`). Other active device sessions for the user remain unaffected.
  > [!NOTE]
  > **Security Architecture (Phase E2.7):**
  > Database-backed refresh tokens are stored exclusively as 64-character SHA-256 hashes in `refresh_tokens`. Raw refresh tokens are never persisted in the database or logged. Token rotation is concurrency-safe and enforces family-wide revocation on token replay. Existing issued access tokens remain stateless with a 15-minute lifespan and enforce role-based authorization via `requireAuth`.
- `GET /api/v1/auth/me`: Requires a valid access token in `Authorization: Bearer <token>` and returns the active user profile (`id`, `email`, `fullName`, `role`, `phone`, `avatarUrl`). Returns `401 Unauthorized` if the token is missing, expired, or invalid.


---

### 4. Admin Inventory & Property Endpoints (Protected: `SUPER_ADMIN`, `ADMIN`)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/admin/properties` | Paginated admin list (filters by `DRAFT`, `PUBLISHED`, `ARCHIVED`, `SOLD`, agent). |
| `POST` | `/api/v1/admin/properties` | Create draft property listing. |
| `GET` | `/api/v1/admin/properties/:id` | Get full property with private metadata and lead counts. |
| `PUT` | `/api/v1/admin/properties/:id` | Update complete property information. |
| `PATCH` | `/api/v1/admin/properties/:id/status` | Update publication (`PUBLISHED`, `DRAFT`, `ARCHIVED`) or availability (`AVAILABLE`, `UNDER_OFFER`, `SOLD`, `RENTED`). |
| `DELETE` | `/api/v1/admin/properties/:id` | Soft delete or archive property. |
| `POST` | `/api/v1/admin/properties/:id/images` | Upload image files (Multer multi-part, max 10 files per request). |
| `DELETE` | `/api/v1/admin/properties/:id/images/:imageId` | Remove image file and record. |
| `PATCH` | `/api/v1/admin/properties/:id/images/reorder` | Update display order and primary thumbnail flag. |

---

### 5. Admin Lead Management & CRM Endpoints (Protected: `SUPER_ADMIN`, `ADMIN`, `AGENT`)

#### 5.1 List & Search Leads
- **Method:** `GET`
- **URL:** `/api/v1/admin/leads`
- **Query Parameters:** `status`, `assignedAgentId`, `propertyId`, `search` (name, phone, email, ref), `page`, `limit`.
- **Response `200 OK`:** Returns paginated lead list with property thumbnail and assigned agent details.

#### 5.2 Update Lead Status Pipeline
- **Method:** `PATCH`
- **URL:** `/api/v1/admin/leads/:id/status`
- **Request Body:**
  ```json
  {
    "status": "QUALIFIED",
    "notes": "Spoke via phone. Pre-approved budget of 4 Crore. Scheduled inspection.",
    "lostReason": null
  }
  ```

#### 5.3 Assign Lead to Agent
- **Method:** `PATCH`
- **URL:** `/api/v1/admin/leads/:id/assign`
- **Request Body:** `{ "agentId": "u-202" }`

#### 5.4 Add Activity / Follow-Up Note
- **Method:** `POST`
- **URL:** `/api/v1/admin/leads/:id/activities`
- **Request Body:**
  ```json
  {
    "activityType": "CALL",
    "notes": "Client requested floor plan PDF via WhatsApp. Sent at 2:15 PM.",
    "nextFollowUpDate": "2026-10-23T10:00:00.000Z"
  }
  ```

---

### 6. Admin Dashboard Metrics & Analytics (Protected)

- **Method:** `GET`
- **URL:** `/api/v1/admin/analytics/overview`
- **Purpose:** Powers dashboard metric cards and summary charts directly from database aggregation.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "inventory": {
        "totalProperties": 142,
        "published": 118,
        "drafts": 14,
        "sold": 7,
        "rented": 3
      },
      "leads": {
        "newToday": 6,
        "totalActive": 58,
        "requiringFollowUp": 9,
        "conversionRate": 14.2
      },
      "appointments": {
        "upcomingNext7Days": 8,
        "pendingConfirmation": 3
      },
      "recentActivities": [
        {
          "id": "act-01",
          "leadReference": "LD-84910",
          "action": "Viewing Confirmed for DHA Villa",
          "agentName": "Bilal Ahmed",
          "timestamp": "2026-10-20T14:10:00.000Z"
        }
      ]
    }
  }
  ```
