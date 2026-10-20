# Product Requirements Document (PRD)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Status:** Approved / Foundation Stage  
**Target Domain:** Premium Real Estate Agency Listing & CRM Platform (Single-Agency Architecture with Multi-Agent Workflow)  
**Functional Benchmark:** Zameen.com (Functionality, Location/Category Search, Lead Capture, Listing Attributes)  
**Visual & UX Benchmark:** Original Bespoke Luxury Architectural Identity  

---

### 1. Executive Summary & Business Objectives

#### 1.1 Overview
The platform is a production-grade, relational-database-driven web application tailored for a high-growth real estate brokerage/agency. It provides an intuitive, high-performance public property portal for buyers and tenants, seamlessly linked with an end-to-end Administrative Dashboard, Property Inventory Management, and Lead Management CRM.

#### 1.2 Core Business Objectives
- **Drive High-Intent Inquiries:** Convert public visitors into qualified leads through targeted search, rich visual media (high-resolution photography, floor plans, specs, virtual 3D property previews), and instant friction-free inquiry/appointment forms.
- **Flawless Operational Loop:** Implement an unbroken business loop:
  $$\text{Admin creates/publishes} \longrightarrow \text{Visitor searches/views} \longrightarrow \text{Visitor submits lead} \longrightarrow \text{Lead saved in MySQL} \longrightarrow \text{Admin notified} \longrightarrow \text{Agent assigned/follows up} \longrightarrow \text{Deal Won/Lost}$$
- **Data Integrity & Exclusive Control:** Provide absolute control over inventory statuses (`Draft`, `Published`, `Under Offer`, `Reserved`, `Sold`, `Rented`, `Archived`). Ensure non-public listings never leak through public search or API endpoints.
- **Enterprise-Grade Foundation:** Eliminate static mockups and hardcoded demo analytics. Every metric, search filter, property attribute, and lead status is real-time and backed by MySQL via an Express + Prisma backend.

---

### 2. User Personas & Target Customers

| Persona ID | Role | Key Motivations & Needs | Pain Points to Solve |
| :--- | :--- | :--- | :--- |
| **PER-01** | **Property Buyer / Investor** | Seeking verified residential or commercial properties to buy. Needs accurate pricing, location hierarchy (City $\rightarrow$ Area $\rightarrow$ Sector/Society), room specs, amenities, and immediate booking for private viewings. | Outdated listings, phantom properties already sold, lack of transparent pricing and agent response delays. |
| **PER-02** | **Tenant / Renter** | Looking for rental homes/flats/offices with specific rental yields, furnished status, lease terms, and convenient inquiry via WhatsApp/Direct Form. | Stale availability status, hidden maintenance fees, unresponsive listing agents. |
| **PER-03** | **Agency Admin / Broker** | Complete oversight of listings inventory, publication states, team agent assignments, incoming lead volume, pipeline health, and appointment schedules. | Disconnected spreadsheets, lost leads, manual follow-up chaos, no audit trail of agent activities. |
| **PER-04** | **Sales Agent** | Rapid access to assigned leads, automated notifications of new inquiries, client history notes, status progression (`New` $\rightarrow$ `Negotiation` $\rightarrow$ `Won`), and viewing schedule calendar. | Missing customer context, duplicate follow-ups, complicated CRM interfaces. |

---

### 3. Business Scope & Boundary

#### 3.1 In-Scope (MVP & Production Phase 1)
- **Single-Agency Multi-User Model:** Super Admin, Admin, and Sales Agents managing agency-owned or agency-represented inventory.
- **Complete Property Inventory Engine:** Buy and Rent listings; Residential and Commercial property categories (Houses, Apartments, Plots, Commercial Offices, Shops, Villas, Penthouses).
- **Zameen-Style Location Hierarchy:** City $\rightarrow$ Location/Area $\rightarrow$ Sub-community/Society with full faceted filtering.
- **Public Portal:** Cinematic Hero section, dynamic search bar, property cards, detail pages, lightbox galleries, 3D interactive showcase fallback/model viewer, viewing appointment bookings, contact forms, WhatsApp click-to-chat.
- **Secured Admin CRM:** Real-time analytics, property CRUD with image upload/reordering, lead pipeline management (`New`, `Contacted`, `Qualified`, `Viewing Scheduled`, `Negotiation`, `Won`, `Lost`), lead assignment, activity logging, appointment confirmation/rescheduling.
- **Relational Data & Security:** MySQL with foreign keys, indexes, transactions, JWT authentication, bcrypt password hashing, CSRF/CORS safeguards, rate limiting, and input sanitization.

#### 3.2 Out-of-Scope (Future Expansion)
- Multi-tenant marketplace where external third-party agencies sign up and pay subscription fees.
- Real-time in-app escrow or card payment gateways for real estate deposits (compliance/legal variance).
- Direct inbound WhatsApp Webhook chatbot (Phase 1 utilizes validated one-click WhatsApp Business direct link with pre-filled property reference).

---

### 4. Functional Requirements (Traceable)

#### 4.1 Public Portal & Search
- **FR-001 (Intent Toggle):** Public visitors must be able to toggle between "Buy" and "Rent" on all search interfaces.
- **FR-002 (Faceted Search Engine):** The search interface must filter properties by:
  - Purpose (`FOR_SALE`, `FOR_RENT`)
  - Property Type (`HOUSE`, `APARTMENT`, `PLOT`, `COMMERCIAL`, `VILLA`, `PENTHOUSE`, `OFFICE`, `SHOP`)
  - Location (City ID, Area, Society)
  - Price Range (`minPrice`, `maxPrice`)
  - Area Size & Unit (`Marla`, `Sq Ft`, `Sq Yd`, `Kanal`)
  - Bedrooms (`1+`, `2+`, `3+`, `4+`, `5+`) & Bathrooms
  - Availability Status (`AVAILABLE` only for public; `UNDER_OFFER` badged)
  - Amenities (Electricity, Water, Sui Gas, Security Staff, Elevator, Parking)
- **FR-003 (Search Sorting & Pagination):** Visitors can sort results by `Newest`, `Price: Low to High`, `Price: High to Low`, and `Area: High to Low`. Results must be server-paginated (default 12 per page) with page numbers, total count, and page size controls.
- **FR-004 (Property Detail Page):** Each published listing must have a SEO-friendly canonical URL (`/properties/[slug]`), unique property reference ID (e.g., `PK-78401`), full high-resolution image gallery, video tour link, interactive specifications grid, amenities checklist, location highlights, agent contact card, and similar properties recommendation.
- **FR-005 (Featured & Latest Showcases):** The homepage must dynamically render featured listings marked by the admin, latest market listings, popular cities/locations, and agency service overviews.
- **FR-006 (Interactive 3D Property Showcase):** Selected premium listings must feature a Three.js / React Three Fiber interactive 3D architectural viewer with orbit controls, camera presets, day/night lighting toggles, and feature annotations, with automatic smooth fallback to optimized photo carousels if WebGL is unavailable.

#### 4.2 Lead Capture & Appointment Booking
- **FR-007 (Inquiry Submission):** Visitors must be able to submit an inquiry from any property detail page with Name, Email, Phone Number, and Message.
- **FR-008 (Viewing Appointment Booking):** Visitors must be able to request an on-site or virtual viewing by specifying a preferred date, time slot, and communication channel (Phone / WhatsApp).
- **FR-009 (Anti-Spam & Validation):** Backend must strictly validate phone numbers (E.164 / local format), RFC-compliant email, sanitize inputs against XSS, and enforce IP-based rate limiting (max 5 inquiries per 15 minutes per IP).
- **FR-010 (Lead Persistence):** Inquiries and appointments must be atomically written to MySQL with status `NEW`, linked to the exact `propertyId` and source tracking params (UTM / Referrer).
- **FR-011 (Admin & Agent Notification):** Upon successful lead persistence, an internal notification record must be created and an email alert triggered to the assigned agent and admin via configured SMTP / transactional email provider.

#### 4.3 Admin Dashboard & Inventory Management
- **FR-012 (Role-Based Access Control):** Support roles `SUPER_ADMIN`, `ADMIN`, and `AGENT`. Routes and API actions must be enforced via backend JWT middleware.
- **FR-013 (Real-Time Metrics):** Dashboard home must calculate live statistics directly from MySQL:
  - Total Properties, Active Published, Drafts, Sold, Rented
  - Total Inquiries (Today, This Week, Total)
  - Unassigned Leads & High-Priority Follow-ups
  - Upcoming Scheduled Viewings (Next 7 Days)
- **FR-014 (Property CRUD & Publishing Lifecycle):**
  - Admins can create listings with title, slug, description, price, purpose, category, location, coordinates, bedrooms, bathrooms, area, area unit, amenities, and agent assignment.
  - Supported publication states: `DRAFT`, `PUBLISHED`, `ARCHIVED`.
  - Supported operational states: `AVAILABLE`, `UNDER_OFFER`, `RESERVED`, `SOLD`, `RENTED`.
  - Public queries must filter exclusively for `publicationStatus = 'PUBLISHED'`.
- **FR-015 (Media Management):** Support multi-image upload with client-side preview, validation (JPEG/PNG/WebP, max 5MB), drag-to-reorder, primary thumbnail selection, and title tags.
- **FR-016 (Lead Management CRM):**
  - Table of all leads with search (by name, phone, email, reference ID), filter by status, property, and assigned agent.
  - Pipeline progression: `NEW` $\rightarrow$ `CONTACTED` $\rightarrow$ `QUALIFIED` $\rightarrow$ `VIEWING_SCHEDULED` $\rightarrow$ `NEGOTIATION` $\rightarrow$ `WON` $\rightarrow$ `LOST`.
  - Ability to assign/reassign to agents, add timestamped follow-up notes, and set next follow-up dates.
- **FR-017 (Appointment Scheduling):** Calendar and list view of viewing requests. Admin/Agent can confirm, reschedule, or cancel appointments, sending an automatic notification update to the visitor.

---

### 5. Non-Functional Requirements (NFRs)

#### 5.1 Performance & Core Web Vitals
- **NFR-001 (Response Time):** Public API endpoints (`GET /api/v1/properties`) must respond in $< 200\text{ms}$ under normal load with index optimization.
- **NFR-002 (Lighthouse Score):** Target Lighthouse scores $\ge 90$ for Performance, Accessibility, Best Practices, and SEO on desktop; $\ge 80$ on mobile.
- **NFR-003 (Core Web Vitals):** LCP $< 2.5\text{s}$, INP $< 200\text{ms}$, CLS $< 0.1$.
- **NFR-004 (Image Delivery):** Next.js Image component optimization with modern formats (AVIF/WebP), responsive `srcset`, and lazy loading.

#### 5.2 Security & Data Protection
- **NFR-005 (Authentication):** JWT-based authentication using `httpOnly`, `Secure`, `SameSite=Lax` cookies or Bearer Authorization headers with rotating refresh tokens.
- **NFR-006 (Password Security):** Passwords hashed using `bcrypt` (work factor 12) or Argon2id.
- **NFR-007 (SQL Injection Prevention):** Zero raw unsanitized SQL queries. All database access must use Prisma ORM parameterized queries.
- **NFR-008 (CORS & Headers):** Configured CORS whitelist, Helmet security headers (CSP, HSTS, X-Content-Type-Options, Frameguard).
- **NFR-009 (Rate Limiting):** Strict rate limiting on auth endpoints (5 attempts per 15 minutes) and inquiry submission (5 submissions per 15 minutes).

#### 5.3 Reliability, Scalability & Maintainability
- **NFR-010 (Uptime & Graceful Degradation):** Application components must fail gracefully. If 3D canvas fails to initialize, the fallback high-res photo gallery renders immediately.
- **NFR-011 (Database Migrations):** Zero manual DB schema changes in production. All schema evolution governed by Prisma migrations (`prisma migrate deploy`).
- **NFR-012 (Logging & Auditability):** Centralized structured JSON logging using Winston/Pino. Critical administrative mutations (publishing, status change, agent reassignment) recorded in `AuditLog` table.

---

### 6. User Stories & Acceptance Criteria

#### US-01: Public Property Search
*As a home seeker, I want to filter listings by city, bedroom count, and budget so that I only see properties matching my family's needs.*
- **AC-01.1:** Selecting "Buy", "Lahore", "DHA Phase 6", "3 Beds", and "Budget 2.5 Crore - 3.5 Crore" returns only properties strictly matching these criteria.
- **AC-01.2:** Unpublished, draft, or sold properties are excluded from results.
- **AC-01.3:** If zero results match, an empty-state screen displays suggested alternative areas and a "Reset Filters" button.

#### US-02: Instant Lead Capture & Notification
*As a property buyer viewing an apartment detail page, I want to submit a viewing request with my contact info so that an agent contacts me quickly.*
- **AC-02.1:** Form checks valid phone number, non-empty name, and valid email on client and server.
- **AC-02.2:** On submit, button transitions to a disabled loading spinner.
- **AC-02.3:** Upon successful HTTP 201 response, a success toast appears with a reference tracking code, and the form resets.
- **AC-02.4:** Lead record appears instantaneously in the Admin Lead Inbox with property reference and status `NEW`.

#### US-03: Admin Property Publishing Workflow
*As an agency administrator, I want to review a drafted property, verify image ordering, and switch its status to Published so that it goes live immediately.*
- **AC-03.1:** Admin validates all required fields (title, price, location, at least 1 image).
- **AC-03.2:** When status transitions from `DRAFT` to `PUBLISHED`, the listing appears instantly in public search results and is accessible via its canonical slug.
- **AC-03.3:** When status is toggled to `ARCHIVED` or `DRAFT`, any public request to its URL returns a clean HTTP 404 / "Listing Unavailable" page without disclosing private data.

---

### 7. MVP Boundary vs. Future Roadmap

```
+---------------------------------------------------------------------------------+
|                                 PHASE 1 (MVP)                                   |
| - Full Next.js 15+ App Router Frontend + Responsive Navigation                  |
| - Express.js + TypeScript REST Backend with Centralized Middleware              |
| - MySQL + Prisma ORM with Migrations & Seed Data                                |
| - Zameen-Style Filtered Search Engine (Buy/Rent, Category, City, Price, Beds)   |
| - Property Details with High-Res Lightbox Gallery & Interactive 3D Showcase    |
| - Public Inquiry & Viewing Booking Forms with Rate Limiting & E.164 Validation  |
| - Complete Admin Dashboard with Live Database Metrics                           |
| - Property Management CRUD + Multi-Image Upload & Publication Controls          |
| - Lead Management CRM (Pipeline stages, Agent assignment, Notes, Activities)   |
| - Appointment Scheduling & Confirmation Engine                                  |
| - SEO Optimizations (OpenGraph, JSON-LD RealEstateListing, XML Sitemap)         |
+---------------------------------------------------------------------------------+
                                       |
                                       v
+---------------------------------------------------------------------------------+
|                                 PHASE 2 (POST-MVP)                              |
| - Inbound WhatsApp Business Webhook API Integration                             |
| - Multi-Branch / Multi-Office Agency Hierarchies                                |
| - Automated SMS Gateway (Twilio / Local Telco) for Instant Viewing SMS          |
| - Interactive Map Drawing / Polygonal Geospatial Boundary Search (GIS)          |
| - Mortgage & Installment Schedule Calculators                                   |
| - User Saved Searches & Automated Email Alerts for Matching Listings            |
+---------------------------------------------------------------------------------+
```

---

### 8. Success Metrics (KPIs)
- **Lead Submission Completion Rate:** $\ge 12\%$ of visitors who view a property detail page trigger an inquiry or appointment modal.
- **Response Latency:** Server response time for catalog searches under 150ms.
- **Lead Qualification Speed:** Mean time from lead creation to agent assignment $< 15\text{ minutes}$.
- **Zero Orphaned Leads:** 100% of submitted leads reliably stored in MySQL with verified foreign keys to properties.
