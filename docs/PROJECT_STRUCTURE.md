# Project Structure Specification (PROJECT_STRUCTURE.md)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Repository Style:** Clean Decoupled Full-Stack Architecture  

---

### 1. Root Repository Layout

```
realestate/
├── .git/                      # Git repository metadata
├── docs/                      # Complete system documentation (PRD, TRD, DB, API, etc.)
│   ├── PRD.md
│   ├── TRD.md
│   ├── APP_FLOW.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API_SPEC.md
│   ├── UI_UX_SPEC.md
│   ├── COMPONENT_ARCHITECTURE.md
│   ├── PROJECT_STRUCTURE.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── TEST_PLAN.md
│   └── DEPLOYMENT.md
├── frontend/                  # Next.js 15+ App Router Frontend Application
├── backend/                   # Express.js + TypeScript REST API Service
├── database/                  # Prisma Schema, Migrations & Database Seeds
├── tests/                     # End-to-End and Integration Test Suites (Playwright/Jest)
├── .env.example               # Root environment configuration template
├── package.json               # Root workspace scripts (orchestrating dev, build, lint)
└── README.md                  # Project overview and quickstart guide
```

---

### 2. Frontend Application Structure (`frontend/`)

```
frontend/
├── public/                    # Static public assets
│   ├── icons/                 # SVG system and category icons
│   ├── images/                # Static brand graphics and hero fallbacks
│   ├── models/                # 3D assets (GLTF / GLB architectural models)
│   └── favicon.ico
├── src/
│   ├── app/                   # Next.js 15 App Router Routes
│   │   ├── (public)/          # Route group: Public website
│   │   │   ├── layout.tsx     # Public root layout (Navbar, Footer, ToastProvider)
│   │   │   ├── page.tsx       # Homepage (Cinematic Hero, Search, Featured, 3D Showcase)
│   │   │   ├── properties/
│   │   │   │   ├── page.tsx   # Catalog search & filter results page
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx # Single property detail, gallery, inquiry & booking
│   │   │   ├── about/
│   │   │   │   └── page.tsx   # Agency profile & leadership
│   │   │   ├── contact/
│   │   │   │   └── page.tsx   # General contact form & office locations
│   │   │   └── not-found.tsx  # Custom luxury 404 handler
│   │   ├── admin/             # Route group: Secured Admin CRM
│   │   │   ├── login/
│   │   │   │   └── page.tsx   # Admin authentication login screen
│   │   │   ├── layout.tsx     # Admin layout (Protected route guard, Sidebar, Header)
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx   # Analytics overview & live operational metrics
│   │   │   ├── properties/
│   │   │   │   ├── page.tsx   # Inventory table (Filter by Draft/Published/Sold)
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx # Property creation wizard
│   │   │   │   └── [id]/
│   │   │   │       └── edit/page.tsx # Property editor & media reorder
│   │   │   ├── leads/
│   │   │   │   └── page.tsx   # Lead pipeline CRM (Status pipeline, Agent assign)
│   │   │   ├── appointments/
│   │   │   │   └── page.tsx   # Viewing calendar & slot confirmation
│   │   │   └── settings/
│   │   │       └── page.tsx   # Agency settings & profile
│   │   ├── api/               # Next.js internal edge routes (if needed for revalidation)
│   │   ├── layout.tsx         # Global HTML root layout & fonts
│   │   ├── globals.css        # Tailwind CSS imports & custom utility classes
│   │   └── providers.tsx      # QueryClientProvider, ToastProvider, AuthProvider
│   ├── components/            # Reusable UI component library
│   │   ├── ui/                # Core primitives (Button, Input, Badge, Modal, Card)
│   │   ├── common/            # Navbar, Footer, Breadcrumbs, Pagination
│   │   ├── property/          # PropertyCard, PropertyGrid, PropertyGallery, SpecsGrid
│   │   ├── search/            # FilterBar, PriceSlider, LocationSelect, BedroomSelector
│   │   ├── inquiry/           # InquiryForm, AppointmentModal, WhatsAppButton
│   │   ├── three/             # Property3DViewer, SceneCanvas, ModelLoader
│   │   ├── admin/             # MetricCard, StatusBadge, ImageDropzone, LeadDrawer
│   │   └── feedback/          # Toast, SkeletonCard, EmptyState, ErrorBoundary
│   ├── hooks/                 # Custom React hooks
│   │   ├── useProperties.ts   # Client query hooks with caching
│   │   ├── useDebounce.ts     # Search input debouncer
│   │   └── useMediaQuery.ts   # Responsive breakpoint listener
│   ├── lib/                   # Utility helpers and API client
│   │   ├── api-client.ts      # Axios / Fetch client with auth interceptors
│   │   ├── formatters.ts      # Currency (PKR/USD), Area formatting, Date utilities
│   │   └── constants.ts       # Enum constants and app metadata
│   ├── types/                 # Shared TypeScript interfaces for frontend
│   │   ├── property.ts
│   │   ├── lead.ts
│   │   └── api.ts
│   └── validators/            # Client-side form validation schemas (Zod)
│       ├── inquiry.schema.ts
│       └── property.schema.ts
├── tailwind.config.ts         # Tailwind design system configuration
├── tsconfig.json              # TypeScript strict configuration
└── package.json               # Frontend dependencies
```

---

### 3. Backend Service Structure (`backend/`)

```
backend/
├── src/
│   ├── config/                # Environment variables, database connection, mailer config
│   │   ├── environment.ts     # Zod validated env variables
│   │   ├── database.ts        # Prisma client singleton
│   │   └── mailer.ts          # Nodemailer SMTP transporter setup
│   ├── controllers/           # HTTP Request / Response Handlers
│   │   ├── auth.controller.ts
│   │   ├── public-property.controller.ts
│   │   ├── admin-property.controller.ts
│   │   ├── public-lead.controller.ts
│   │   ├── admin-lead.controller.ts
│   │   ├── appointment.controller.ts
│   │   └── analytics.controller.ts
│   ├── services/              # Pure Domain Business Logic
│   │   ├── auth.service.ts
│   │   ├── property.service.ts
│   │   ├── lead.service.ts
│   │   ├── appointment.service.ts
│   │   ├── media.service.ts
│   │   ├── notification.service.ts
│   │   └── analytics.service.ts
│   ├── repositories/          # Data Access Layer (Prisma Queries)
│   │   ├── property.repository.ts
│   │   ├── lead.repository.ts
│   │   └── user.repository.ts
│   ├── middleware/            # Express Middleware Chain
│   │   ├── auth.middleware.ts        # JWT verification & RBAC guard
│   │   ├── validate.middleware.ts    # Zod schema parser
│   │   ├── rate-limit.middleware.ts  # Express-rate-limit instances
│   │   ├── upload.middleware.ts      # Multer file storage & validation
│   │   ├── error.middleware.ts       # Centralized error handler
│   │   └── logger.middleware.ts      # Pino / Morgan HTTP logger
│   ├── routes/                # Express Route Declarations
│   │   ├── index.ts           # Root router (/api/v1)
│   │   ├── auth.routes.ts
│   │   ├── public.routes.ts   # Unauthenticated catalog & lead routes
│   │   └── admin.routes.ts    # Protected admin & agent routes
│   ├── validators/            # Backend Zod Input Validation Schemas
│   │   ├── auth.validator.ts
│   │   ├── property.validator.ts
│   │   └── lead.validator.ts
│   ├── types/                 # Express and DTO TypeScript definitions
│   │   ├── express.d.ts       # Augmented Express Request with user payload
│   │   └── dto/
│   ├── utils/                 # Utility helpers (Slug generator, reference ID generator)
│   │   ├── slugify.ts
│   │   ├── code-generator.ts
│   │   └── api-response.ts
│   └── app.ts                 # Express application initialization & middleware assembly
├── uploads/                   # Local storage directory for property images & models
│   ├── properties/
│   └── avatars/
├── tsconfig.json              # Backend TypeScript strict settings
└── package.json               # Backend dependencies
```

---

### 4. Database Structure (`database/`)

```
database/
├── prisma/
│   ├── schema.prisma          # Authoritative Prisma database schema
│   └── migrations/            # Auto-generated SQL migration files
├── seed/                      # Structured seed scripts for development
│   ├── seed.ts                # Main seed entrypoint
│   ├── users.seed.ts          # SuperAdmin & Agent initial accounts
│   ├── categories.seed.ts     # House, Apartment, Plot, Commercial
│   ├── locations.seed.ts      # Cities, DHA Phases, Bahria Town, Gulberg
│   └── properties.seed.ts     # Realistic listings with images and specs
└── backup.sh                  # Database backup automation script
```
