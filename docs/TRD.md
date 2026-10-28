# Technical Requirements Document (TRD)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Target Environment:** Node.js v20+ / v24+ (Runtime detected: v24.14.0), TypeScript 5+, MySQL 8.0+  
**Architecture Style:** Decoupled Monorepo (Next.js App Router Client + Express TypeScript API Gateway)  

---

### 1. Technology Stack Alignment & Architectural Rationale

> [!NOTE]
> For the complete library inventory, exact package versions, and compatibility specifications, refer directly to the authoritative [**docs/TECH.md**](file:///d:/personal%20project/realestate/docs/TECH.md). This document (`TRD.md`) defines the technical behavior, security constraints, performance requirements, and data flow.

| Architectural Layer | Core Technology | Architectural Role & Technical Rationale |
| :--- | :--- | :--- |
| **Frontend Framework** | **Next.js 15+ & React** | Server-Side Rendering (SSR) for fast First Contentful Paint (FCP) and optimal search engine indexing. React Server Components (RSC) deliver static property specs with zero unnecessary JS bundle overhead. |
| **UI Components & Icons** | **Tailwind CSS, shadcn UI & lucide-react** | Utility-first styling with custom luxury tokens (`#0B0F17`, `#C5A059`). Accessible Radix UI primitives for dialogs, drawers, dropdowns, and selects. Uniform SVG iconography. |
| **Motion & Micro-interactions** | **framer-motion**| **Motion for React**  (`motion`) | Hardware-accelerated transitions, card hover physics, and staggered hero reveals, adhering to `prefers-reduced-motion`. |
| **Interactive 3D Showcase** | **Three.js & React Three Fiber** | Progressive 3D architectural viewer for premier listings with automatic instant fallback to high-resolution photography. |
| **Backend API Gateway** | **Express.js & TypeScript** | Dedicated API service providing complete control over middleware (CORS, Helmet, RateLimiter, Multer) with zero serverless cold starts. |
| **Database & ORM** | **MySQL 8.0+ & Prisma ORM 6.x** | ACID-compliant relational persistence, foreign key cascades, B-Tree composite search indexes, and type-safe automated migrations. |
| **Runtime Validation** | **Zod** | Single source of truth for runtime validation on both client form inputs and Express request bodies/queries. |
| **Security & Authentication** | **JWT & bcryptjs** | Stateless token auth with HTTP-only cookies and Authorization headers; bcrypt password hashing with work factor 12. |
| **Media Pipeline** | **Multer & Sharp** | Local disk storage under Express `/uploads` with Sharp automated WebP conversion; modular interface ready for cloud S3. |
| **Transactional Alerts** | **Nodemailer** | SMTP transporter for instant agent alerts upon lead submission. |

---

### 2. System Architecture & Request-Response Flow

#### 2.1 Decoupled Monorepo Architecture
```
+--------------------------------------------------------------------------------------------------+
|                                      CLIENT LAYER (Browser)                                      |
|   +-----------------------+    +-----------------------+    +--------------------------------+   |
|   | Public Next.js Web    |    | Interactive 3D Canvas |    | Admin CRM Dashboard            |   |
|   | (SSR / React Islands) |    | (Three.js / WebGL)    |    | (Next.js Client Components)    |   |
|   +-----------------------+    +-----------------------+    +--------------------------------+   |
+-----------------------------------------------|--------------------------------------------------+
                                                | HTTPS / JSON
                                                v
+--------------------------------------------------------------------------------------------------+
|                                      API GATEWAY (Express.js)                                    |
|  [Security Middleware: Helmet, CORS, RateLimiter, Compression, Morgan/Pino Logging]              |
|                                                |                                                 |
|          +-------------------------------------+----------------------------------+              |
|          |                                                                        |              |
|          v                                                                        v              |
|   /api/v1/public (Unauthenticated)                                     /api/v1/admin (JWT Guard) |
|   - Properties (Filtered Search, Slugs)                                - Property CRUD & Media   |
|   - Lead Inquiries & Booking POST                                      - Lead Pipeline & CRM     |
|   - Category / Location Catalogs                                       - Analytics & Metrics     |
|   - Site Settings                                                      - User / Agent Management |
|          |                                                                        |              |
|          +-------------------------------------+----------------------------------+              |
|                                                |                                                 |
|                                   [Zod Validation Pipeline]                                      |
|                                                |                                                 |
|                                   [Business Service Layer]                                       |
|                         (PropertyService, LeadService, AuthService)                              |
|                                                |                                                 |
|                                    [Data Access / Prisma]                                        |
+------------------------------------------------|-------------------------------------------------+
                                                 | TCP Pool
                                                 v
+--------------------------------------------------------------------------------------------------+
|                                     DATA & STORAGE TIER                                          |
|   +------------------------------------+             +---------------------------------------+   |
|   | MySQL 8.0 Relational DB            |             | File Storage (Local `/uploads` or S3) |   |
|   | - Properties, Leads, Users, Audits |             | - High-res optimized WebP images      |   |
|   | - B-Tree Indexes on Search Fields  |             | - 3D GLTF / GLB Architectural Models  |   |
|   +------------------------------------+             +---------------------------------------+   |
+--------------------------------------------------------------------------------------------------+
```

#### 2.2 End-to-End Request-Response Flow (Example: Lead Inquiry)
1. **Client Action:** Visitor fills inquiry form on `/properties/luxury-modern-villa-dha-6` and clicks "Submit Inquiry".
2. **Client Validation:** React Hook Form + Zod validates inputs client-side (E.164 phone regex, email syntax).
3. **HTTP Dispatch:** Form posts to `POST http://localhost:5000/api/v1/public/leads` with JSON payload `{ propertyId, name, email, phone, message, preferredContactMethod, source }`.
4. **API Gateway Middleware:**
   - `rateLimiter` verifies IP limit ($< 5\text{ req}/15\text{m}$).
   - `cors` verifies origin header.
   - `zodValidator` strictly validates payload schema and strips unexpected attributes.
5. **Service Layer Execution:**
   - `PropertyService.verifyEligibility(propertyId)` confirms listing exists and is in `PUBLISHED` status.
   - `LeadService.createLead()` initiates a Prisma transaction:
     - Inserts record into `leads` table.
     - Creates corresponding entry in `lead_activities` ("Inquiry submitted via Web Portal").
     - Generates system alert in `notifications` table.
6. **Asynchronous Notification:** Email notification worker triggers via Nodemailer SMTP to notify the listing's assigned agent. (Failure to send email is caught and logged without aborting lead persistence).
7. **Response Envelope:** Returns `HTTP 201 Created` with payload:
   ```json
   {
     "success": true,
     "message": "Your inquiry has been received. Reference: LD-84910",
     "data": {
       "leadId": "c1f7a0b2-...",
       "referenceCode": "LD-84910",
       "createdAt": "2026-10-20T09:30:00Z"
     }
   }
   ```
8. **Client UI State:** Form resets; a confirmation dialog or toast notification displays the unique reference number.

---

### 3. Database Architecture & Data Access Approach

- **Engine:** MySQL 8.0+ with InnoDB storage engine for ACID compliance, transactional integrity, and row-level locking.
- **ORM:** Prisma ORM. Prisma guarantees:
  - Strong compile-time TypeScript typings generated from `schema.prisma`.
  - Migration tracking through `prisma/migrations/`.
  - Relation eager-loading via `include` and `select` to eliminate the classic $N+1$ query hazard.
- **Indexing Strategy:**
  - `properties(slug)`: Unique index for $O(1)$ detail lookups.
  - `properties(publicationStatus, purpose, cityId, propertyType)`: Composite index for high-velocity public catalog filters.
  - `properties(price)` and `properties(createdAt)`: B-Tree indexes for sorting queries.
  - `leads(status, assignedAgentId)`: Composite index for fast CRM filtering.
  - `leads(createdAt)`: Index for dashboard metrics and chronological audits.
- **Concurrency & Transactions:**
  - Status updates (`PUBLISHED`, `SOLD`, `RESERVED`) wrap with audit log generation in `prisma.$transaction([...])`.

---

### 4. Authentication, Authorization & RBAC

- **Authentication Scheme:** JSON Web Tokens (JWT).
  - Short-lived Access Token (15–30 minutes) containing `{ userId, email, role }`.
  - Long-lived Refresh Token (7 days) stored as a secure, HTTP-only, SameSite cookie (`Path=/api/v1/auth`). Hashed with SHA-256 and persisted in `refresh_tokens` table with family ID tracking, concurrency-safe atomic rotation, token reuse detection, and single-session revocation on logout.

- **Password Protection:** `bcryptjs` with salt round factor 12. Passwords are never returned in database selects (`select: { password: false }`).
- **Role Hierarchy:**
  ```
  SUPER_ADMIN (Full access: User management, site settings, all properties, all leads, audit logs)
       |
       v
     ADMIN (Property CRUD, lead assignment, viewing appointments, analytics)
       |
       v
     AGENT (Read/write assigned leads, read properties, manage assigned appointments)
  ```
- **Authorization Middleware:** `requireAuth` extracts and verifies token; `requireRole(['SUPER_ADMIN', 'ADMIN'])` guards high-privilege routes.

---

### 5. API Design Conventions

All endpoints adhere to standardized REST conventions:
- **Base URI:** `/api/v1`
- **Resource Naming:** Nouns in plural form (e.g., `/api/v1/properties`, `/api/v1/leads`).
- **Standardized Response Envelope:**
  ```typescript
  interface ApiResponse<T> {
    success: boolean;
    message: string;
    data?: T;
    meta?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    error?: {
      code: string;
      details?: Record<string, string[]>;
    };
  }
  ```
- **HTTP Status Codes:**
  - `200 OK`: Successful retrieval or update.
  - `201 Created`: Resource successfully created (Lead, Property, User).
  - `400 Bad Request`: Input validation failed (returns Zod error details).
  - `401 Unauthorized`: Missing or invalid JWT.
  - `403 Forbidden`: Authenticated user lacks sufficient role permission.
  - `404 Not Found`: Resource does not exist or is unpublished (for public endpoints).
  - `429 Too Many Requests`: Rate limit exceeded.
  - `500 Internal Server Error`: Unhandled exception (sanitized in production).

---

### 6. Media Storage & Image Optimization Architecture

- **Storage Strategy:**
  - Modular storage adapter interface (`IStorageService`) allowing seamless switching between:
    1. **Local Disk Storage** (`backend/uploads/properties/`) with static serving under `/uploads`.
    2. **Cloud Storage** (AWS S3 / DigitalOcean Spaces / Cloudinary) by setting `STORAGE_DRIVER=s3` in `.env`.
- **Image Processing Pipeline:**
  - Uploaded files are intercepted by `multer` (memory or temp disk).
  - Validated by MIME type (`image/jpeg`, `image/png`, `image/webp`) and file size (max 8MB).
  - Processed via `sharp`:
    - Auto-rotation based on EXIF orientation.
    - Stripping sensitive EXIF metadata (camera serial, GPS tags if private).
    - Generating multi-resolution WebP outputs:
      - Thumbnail: `400x300` (for cards/search)
      - Medium: `800x600` (for tablet/mobile detail)
      - High-Res: `1920x1080` (for desktop lightbox/hero)
- **3D Assets (.gltf / .glb):**
  - Stored with binary validation (`model/gltf-binary`, `model/gltf+json`), served with `gzip` / `brotli` headers and long-term immutable caching (`Cache-Control: public, max-age=31536000, immutable`).

---

### 7. Security, Privacy & Compliance Safeguards

- **Helmet:** Enables CSP, HSTS (`Strict-Transport-Security`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`.
- **CORS Policy:** Strict whitelist allowing only the authorized frontend origin (`FRONTEND_URL`).
- **Rate Limiting:**
  - Global API: 120 requests / 1 minute per IP.
  - Lead submissions: 5 requests / 15 minutes per IP.
  - Authentication: 5 attempts / 15 minutes per IP.
- **Privacy & PII Protection:**
  - Phone numbers and emails are only visible to authenticated agents/admins.
  - Public APIs never expose lead records, internal agent commission notes, or property private owner contact numbers.
  - Logs filter out `password`, `token`, and `creditCard` fields automatically.

---

### 8. Logging, Monitoring & Backup Strategy

- **Structured Logging:** `pino` logger writing JSON formatted logs with timestamps, log levels (`info`, `warn`, `error`), request IDs, and HTTP method/path/status.
- **Audit Logging:** System writes every critical admin mutation (`PropertyCreated`, `PropertyPublished`, `LeadStatusChanged`, `LeadAssigned`, `UserRoleUpdated`) to `audit_logs` table with `userId`, `action`, `resourceId`, and previous/new state diffs.
- **Database Backup Strategy:**
  - Automated nightly logical dump via `mysqldump` with gzip compression.
  - Rotation retention: 7 daily backups, 4 weekly backups.
  - Scripts provided in `deploy/scripts/backup-db.sh` and `deploy/scripts/restore-db.sh` (see `docs/DEPLOYMENT.md`).

---

### 9. Deployment Topology (Hostinger VPS / Node Environments)

- **Target OS:** Ubuntu 22.04 / 24.04 LTS (Hostinger KVM VPS or standard Linux server).
- **Process Manager:** `PM2` clustering for the Express.js API and Next.js production server (`pm2 start ecosystem.config.js`).
- **Reverse Proxy:** `Nginx` handling:
  - SSL Termination (Let's Encrypt Certbot).
  - Routing `/api` requests to Express backend (`port 5000`).
  - Routing static `/uploads` directly with Nginx file caching.
  - Routing all other traffic to Next.js SSR (`port 3000`).
  - Gzip / Brotli compression for JS, CSS, JSON, and WebGL assets.
