# System Architecture Document (ARCHITECTURE.md)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Status:** Approved / Foundation Stage  

---

### 1. High-Level Architecture Diagram

```mermaid
graph TB
    subgraph Client_Tier [Client Presentation Tier]
        NextApp["Next.js 15+ App Router\n(SSR + React Server Components)"]
        ClientIslands["Interactive Client Islands\n(Search Filters, Forms, Modals)"]
        ThreeCanvas["Three.js / React Three Fiber\n(3D Architectural Showcase)"]
        AdminDashboard["Admin Dashboard CRM\n(Role-Protected SPA Interface)"]
    end

    subgraph Gateway_Tier [Application & Security Gateway]
        Nginx["Nginx Reverse Proxy / SSL Termination\n(Hostinger VPS / Linux Server)"]
        ExpressApp["Express.js TypeScript API Service\n(Port 5000)"]
        SecurityMW["Security Middleware\n(Helmet, CORS, RateLimiter, Compression)"]
        AuthMW["Auth Middleware\n(JWT Verification, Role Guard)"]
        ZodMW["Validation Middleware\n(Zod Schemas)"]
    end

    subgraph Service_Tier [Business Logic & Service Layer]
        PropertySvc["Property Service\n(CRUD, Slug generation, Catalog query)"]
        LeadSvc["Lead & CRM Service\n(Inquiries, Status pipeline, Deduplication)"]
        AppointmentSvc["Appointment Service\n(Booking slots, Confirmations)"]
        UserSvc["Auth & User Service\n(Bcrypt hashing, JWT issuance, Roles)"]
        MediaSvc["Media & Storage Service\n(Multer, Sharp WebP, Disk/S3)"]
        NotificationSvc["Notification Service\n(Nodemailer SMTP, Alerts)"]
    end

    subgraph Data_Tier [Data & Persistence Tier]
        PrismaORM["Prisma Client ORM\n(Typed Query Engine, Pool Manager)"]
        MySQL[(MySQL 8.0+ Database\nInnoDB Engine, Foreign Keys, B-Tree Indexes)]
        FileSystem[("Media & Model Storage\n(/uploads or Cloud Object Storage)")]
    end

    NextApp --> Nginx
    AdminDashboard --> Nginx
    Nginx --> ExpressApp

    ExpressApp --> SecurityMW
    SecurityMW --> AuthMW
    AuthMW --> ZodMW

    ZodMW --> PropertySvc
    ZodMW --> LeadSvc
    ZodMW --> AppointmentSvc
    ZodMW --> UserSvc
    ZodMW --> MediaSvc

    LeadSvc --> NotificationSvc
    AppointmentSvc --> NotificationSvc
    MediaSvc --> FileSystem

    PropertySvc --> PrismaORM
    LeadSvc --> PrismaORM
    AppointmentSvc --> PrismaORM
    UserSvc --> PrismaORM

    PrismaORM --> MySQL
```

---

### 2. Responsibilities of Each Layer

#### 2.1 Frontend Tier (`frontend/`)
- **Server Components (RSC):** Render fast initial HTML for search engines, fetch public SEO metadata, output JSON-LD schemas (`RealEstateListing`), and deliver static page layouts with minimal JavaScript payload.
- **Client Islands (`'use client'`):**
  - Instant live filter bar (price range slider, city selector, bedroom toggle).
  - High-resolution image lightbox and carousel.
  - Three.js 3D model canvas with WebGL fallback checks.
  - Interactive forms with client-side Zod validation and toast feedback.
  - Admin dashboard tables, drag-and-drop media uploaders, and lead pipeline Kanban/status toggles.

#### 2.2 API Gateway & Middleware (`backend/src/middleware/`)
- **Security & Network Guarding:**
  - `helmet`: Applies standard security headers to prevent clickjacking, MIME-sniffing, and cross-site scripting.
  - `cors`: Locks down API access strictly to the configured domain.
  - `rateLimiter`: Protects against brute-force password attempts and inquiry form spam.
- **Auth & Access Control:**
  - `authenticate`: Validates Bearer tokens or HTTP-only cookies, decoding the user identity.
  - `authorizeRoles`: Restricts routes according to `SUPER_ADMIN`, `ADMIN`, or `AGENT` permissions.
- **Request Validation:**
  - `validateRequest`: Intercepts route inputs (`body`, `query`, `params`) and parses them against Zod schemas. On failure, responds with structured 400 errors without hitting controllers.

#### 2.3 Business Service Layer (`backend/src/services/`)
- Encapsulates all domain business logic:
  - Validates that a property exists and is published before accepting an inquiry.
  - Enforces slug uniqueness and automatic slug generation from property titles.
  - Implements transactional atomic updates when a lead is created alongside an activity log and notification.
  - Coordinates image processing (downscaling, WebP transcoding) with metadata persistence.

#### 2.4 Data Tier (`backend/src/repositories/` & `database/`)
- **Prisma Client:** Provides zero-string-SQL data access with compile-time type checking.
- **MySQL Database:** Enforces schema constraints, primary keys, foreign key cascades, and composite indexes for fast search queries.

---

### 3. Architecture Decision Records (ADRs)

#### ADR-001: Separate Express.js Backend vs. Next.js Server Actions / API Routes
- **Context:** Next.js supports internal API routes and Server Actions. However, a dedicated Express backend was evaluated.
- **Decision:** Use a dedicated Express.js TypeScript API service alongside Next.js.
- **Rationale:**
  1. Allows fine-grained middleware control (Multer streaming uploads, Sharp image transcoding pipelines, rate-limiting algorithms, and persistent WebSockets/workers).
  2. Ensures clean separation between public UI rendering and core business CRM operations.
  3. Enables direct hosting compatibility with VPS environments (Hostinger Node/PM2 setup) without vendor lock-in to Vercel serverless runtime constraints.
  4. Makes the backend consumable by future mobile apps (Flutter/React Native) without rewriting.

#### ADR-002: MySQL 8.0 with Prisma ORM
- **Context:** Selecting a relational database and data access tool.
- **Decision:** MySQL 8.0+ managed via Prisma ORM.
- **Rationale:**
  1. Real estate platforms have inherently relational data: Properties $\leftrightarrow$ Images $\leftrightarrow$ Categories $\leftrightarrow$ Locations $\leftrightarrow$ Leads $\leftrightarrow$ Agents $\leftrightarrow$ Appointments.
  2. MySQL is widely supported, highly performant on VPS environments, and offers strong B-Tree indexing on composite search fields.
  3. Prisma provides complete TypeScript type synchronization across the entire backend, automated migrations, and prevents SQL injection.

#### ADR-003: Progressive 3D Showcase with Dynamic Fallback
- **Context:** High-end clients demand interactive 3D property previews, but mobile devices or legacy browsers may experience performance degradation or lack WebGL support.
- **Decision:** Implement Three.js + React Three Fiber as an optional, lazy-loaded component with graceful fallback to high-resolution photography and floor plans.
- **Rationale:**
  1. Prevents high bounce rates on slow connections.
  2. Keeps initial bundle sizes light ($< 150\text{KB}$ First Load JS).
  3. Allows 3D models only on flagged premier properties where actual 3D GLTF/GLB models are available, rather than forcing dummy placeholders.

#### ADR-004: Decoupled Media Storage Adapter
- **Context:** Image uploads must function in development on local disk without requiring external paid cloud subscriptions, but must be seamless to switch to AWS S3 or Cloudinary in production.
- **Decision:** Create an abstract `StorageService` interface with `LocalStorageService` and `S3StorageService` implementations selected via `.env`.
- **Rationale:**
  1. Ensures immediate zero-dependency local development.
  2. Allows one-line configuration switch to cloud object storage when production cloud credentials are provided.
