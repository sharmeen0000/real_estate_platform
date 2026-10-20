# Technology Stack Specification (TECH.md)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Status:** Approved & Aligned with Technical Architecture  

---

### 1. Technology Overview Matrix

The project technology stack is strictly defined as follows:

```
+-----------------------------------------------------------------------------------------+
|                                    TECHNOLOGY STACK                                     |
|                                                                                         |
|   USER INTERFACE (UI / FRONTEND)                                                        |
|   ├── Next.js          (App Router, Server Components & Dynamic Client Islands)         |
|   ├── React.js         (Component-Driven Architecture & Hooks)                          |
|   ├── Tailwind CSS     (Utility-First Styling & Custom Luxury Design Tokens)            |
|   ├── shadcn UI        (Accessible, Reusable Radix-Based UI Component Primitives)       |
|   ├── framer-motion    (Fluid Micro-Interactions, Page Transitions & Modal Physics)     |
|   └── lucide           (Crisp, Consistent Vector Iconography via lucide-react)          |
|                                                                                         |
|   BACKEND & DATABASE                                                                    |
|   ├── Node.js / Express (High-Performance RESTful API Services)                         |
|   ├── MySQL            (ACID Relational Database, Constraints & B-Tree Search Indexes)  |
|   ├── Prisma           (Type-Safe ORM, Schema Migrations & Zero-Injection Queries)      |
|   └── bcryptjs         (Secure One-Way Password Hashing with Salt Rounds)               |
+-----------------------------------------------------------------------------------------+
```

---

### 2. User Interface (UI) Tier

#### 2.1 Next.js
- **Version:** `15.x` (App Router)
- **Role:** Primary web framework powering both the public portal and administrative CRM.
- **Key Responsibilities:**
  - Server-Side Rendering (SSR) for fast First Contentful Paint (FCP) and optimal search engine indexing (SEO).
  - React Server Components (RSC) to serve static property data with minimal JavaScript payloads.
  - Streaming rendering with Suspense skeletons for property catalog filters.

#### 2.2 React.js
- **Version:** `19.x` / `18.x`
- **Role:** Core UI library for modular, stateful interactive components.
- **Key Responsibilities:**
  - Interactive search filters (purpose toggle, price sliders, location dropdowns).
  - High-resolution property image gallery and lightbox.
  - Real-time lead inquiry submission forms and appointment booking modals.
  - Admin dashboard tables, lead Kanban status pipeline, and media dropzone.

#### 2.3 Tailwind CSS
- **Version:** `3.4+` / `4.x`
- **Role:** Foundation styling engine.
- **Key Responsibilities:**
  - Zero-runtime CSS with strict utility classes.
  - Custom brand design tokens: Deep Obsidian (`#0B0F17`), Midnight Slate (`#111827`), Warm Champagne Gold (`#C5A059`), Emerald Success (`#10B981`).
  - Responsive design across mobile (`375px+`), tablet (`768px+`), desktop (`1024px+`), and wide screens (`1280px+`).

#### 2.4 shadcn UI
- **Role:** High-end, accessible UI component system built on Radix UI primitives.
- **Key Responsibilities:**
  - Provides unstyled, headless, accessible components customized with our luxury brand styling.
  - Key components used:
    - `Dialog` & `Sheet` (Viewing appointment modal, mobile navigation drawer, lead details slide-over).
    - `DropdownMenu` (Property status changes, agent assignment selector, table actions).
    - `Select` & `Combobox` (City and area search, property category selector, sort options).
    - `Tabs` (Buy / Rent toggle, property specs tabs, admin dashboard views).
    - `Toast` / `Sonner` (Instant feedback on inquiry submission and status updates).
    - `Badge` (Availability badges: `AVAILABLE`, `UNDER_OFFER`, `SOLD`, `RENTED`).
    - `Skeleton` (Shimmering placeholders for property cards and metric cards).

#### 2.5 framer-motion
- **Version:** `11.x+` (Motion for React)
- **Role:** Hardware-accelerated animation and micro-interaction engine.
- **Key Responsibilities:**
  - Cinematic homepage hero reveals (staggered headline entrance, search panel fade-in).
  - Smooth card hover lift and image zoom effects.
  - Animated filter accordion expansions and tab transitions.
  - Full respect for user accessibility preferences via `prefers-reduced-motion`.

#### 2.6 lucide (lucide-react)
- **Role:** Vector icon system.
- **Key Responsibilities:**
  - Real estate attribute icons: Bed, Bath, SquareFootage, LocationPin, Phone, Mail, WhatsApp, Calendar, ShieldCheck, Sparkles.
  - Admin CRM icons: Users, Building, TrendingUp, AlertCircle, CheckCircle, Clock, Filter, Search.

---

### 3. Backend & Data Tier

#### 3.1 MySQL
- **Version:** `8.0+` (InnoDB Storage Engine)
- **Role:** Relational database of record for all business data.
- **Key Responsibilities:**
  - Strict referential integrity via foreign keys (`properties` $\leftrightarrow$ `leads` $\leftrightarrow$ `users` $\leftrightarrow$ `locations`).
  - B-Tree composite indexes for instant property searches (`publicationStatus`, `purpose`, `categoryId`, `price`).
  - ACID-compliant transactions for atomic lead creation and audit log recording.

#### 3.2 Prisma
- **Version:** `Prisma ORM 6.x`
- **Role:** Type-safe database client and migration tool.
- **Key Responsibilities:**
  - Automated database schema migrations (`prisma migrate dev`, `prisma migrate deploy`).
  - Synchronized TypeScript type definitions directly from `schema.prisma`.
  - Compile-time query validation preventing SQL injection and $N+1$ query overhead.
  - Structured development seed scripts (`database/seed/`).

#### 3.3 bcryptjs
- **Version:** Latest stable
- **Role:** Cryptographic password hashing.
- **Key Responsibilities:**
  - Strong one-way password hashing (work factor / salt rounds: 12) for all administrative and agent accounts.
  - Protection against rainbow table attacks and credential leakage.
  - Passwords are strictly excluded from all database select queries.

---

### 4. Supporting Services & Libraries

- **API Architecture:** Express.js REST API with TypeScript and modular service/controller layers.
- **Validation:** Zod for runtime schema validation on both frontend forms and backend API payloads.
- **Interactive 3D:** Three.js + React Three Fiber for selected featured luxury property showcases with automatic photo fallbacks.
- **Media Optimization:** Multer for file streaming and Sharp for server-side WebP image generation.
- **Notifications:** Nodemailer for SMTP email alerts with extensible webhook support.
