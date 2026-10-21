# ApnaProperty — Production-Ready Real Estate & Lead Platform

A modern, relational-database-driven real estate platform and lead management CRM inspired by the comprehensive functionality of **Zameen.com** with a bespoke luxury architectural visual identity.

---

## 🏛️ System Architecture Overview

The platform uses a decoupled full-stack architecture built for high performance, verified SEO, and seamless VPS deployment (e.g. Hostinger KVM VPS):

- **Public Frontend:** Next.js 15+ (App Router, Server Components & Client Islands), React.js, Tailwind CSS, shadcn UI component primitives, Lucide icons, framer-motion,Motion for React, and Three.js / React Three Fiber for selected 3D property previews.
- **Backend API Gateway:** Express.js + TypeScript, Zod validation, bcryptjs password hashing, JWT authentication with role-based access control (`SUPER_ADMIN`, `ADMIN`, `AGENT`), rate limiting, Multer + Sharp image processing, and Nodemailer SMTP alerts.
- **Relational Database:** MySQL 8.0+ managed via Prisma ORM 6.x with strict foreign keys, composite search indexes, atomic transactions, and migrations.

---

## 📖 Complete Documentation Index

Before implementation, the complete system was specified and documented under [`docs/`](file:///d:/personal%20project/realestate/docs):

| Document | Description |
| :--- | :--- |
| [**RULES.md**](file:///d:/personal%20project/realestate/RULES.md) | Mandatory Engineering Rules: Protection of existing work, architecture standards, security, and AI workflow protocol. |
| [**docs/TECH.md**](file:///d:/personal%20project/realestate/docs/TECH.md) | Official Technology Stack: UI (Next.js, React.js, Tailwind, shadcn UI, framer-motion, lucide) and Backend (MySQL, Prisma, bcryptjs). |
| [**docs/PRD.md**](file:///d:/personal%20project/realestate/docs/PRD.md) | Product Requirements Document: Business objectives, user personas, FR-001 to FR-017, NFRs, user stories with acceptance criteria, MVP boundary. |
| [**TRD.md**](file:///d:/personal%20project/realestate/docs/TRD.md) | Technical Requirements Document: Tech stack rationale, system flow, MySQL/Prisma data access, JWT/RBAC security, Sharp media pipelines. |
| [**APP_FLOW.md**](file:///d:/personal%20project/realestate/docs/APP_FLOW.md) | Application Flows: Mermaid sequence/state diagrams for search, property detail, inquiry submission, admin publishing, and CRM lead pipeline. |
| [**ARCHITECTURE.md**](file:///d:/personal%20project/realestate/docs/ARCHITECTURE.md) | System Architecture: Layer responsibilities, data flow, and Architecture Decision Records (ADR-001 to ADR-004). |
| [**DATABASE.md**](file:///d:/personal%20project/realestate/docs/DATABASE.md) | Database Specification: Full ER diagram, data dictionary, composite search indexes, complete Prisma schema, and seed strategy. |
| [**API_SPEC.md**](file:///d:/personal%20project/realestate/docs/API_SPEC.md) | REST API Contract: All public and protected endpoints with query parameters, request/response bodies, Zod rules, and HTTP status codes. |
| [**UI_UX_SPEC.md**](file:///d:/personal%20project/realestate/docs/UI_UX_SPEC.md) | UI/UX Specification: Brand identity (*ApnaProperty*), typography, luxury color tokens, responsive breakpoints, component states, and motion rules. |
| [**COMPONENT_ARCHITECTURE.md**](file:///d:/personal%20project/realestate/docs/COMPONENT_ARCHITECTURE.md) | Component Architecture: Component tree, client vs server component boundaries, and strict TypeScript props interfaces. |
| [**PROJECT_STRUCTURE.md**](file:///d:/personal%20project/realestate/docs/PROJECT_STRUCTURE.md) | Project Structure: Directory organization for `frontend/`, `backend/`, and `database/`. |
| [**IMPLEMENTATION_PLAN.md**](file:///d:/personal%20project/realestate/docs/IMPLEMENTATION_PLAN.md) | Phased Implementation Plan: 9 detailed phases with dependencies, acceptance criteria, and status tracking. |
| [**TEST_PLAN.md**](file:///d:/personal%20project/realestate/docs/TEST_PLAN.md) | Quality Assurance & Testing Plan: Unit, integration, and Playwright E2E suites verifying the critical property-to-lead workflow. |
| [**DEPLOYMENT.md**](file:///d:/personal%20project/realestate/docs/DEPLOYMENT.md) | Deployment Guide: Environment variables, local setup, Hostinger VPS setup, Nginx reverse proxy config, PM2 clustering, and database backup scripts. |

---

## ⚡ The Primary Business Loop

$$\text{Admin creates property} \longrightarrow \text{Saved in MySQL} \longrightarrow \text{Admin publishes} \longrightarrow \text{Visible on public site} \longrightarrow \text{Visitor submits inquiry/viewing} \longrightarrow \text{Lead saved in MySQL} \longrightarrow \text{Admin notified} \longrightarrow \text{Lead assigned & followed up}$$

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- Node.js v20+ or v24+ (Tested on Node.js v24.14.0)
- MySQL Server 8.0+ running locally on port 3306

### 2. Setup Steps
```bash
# Copy environment variables
cp .env.example .env

# Install dependencies (orchestrated in Phase 2)
npm install

# Run database migrations and realistic seeds
cd database
npx prisma migrate dev --name init_realestate_schema
npx prisma db seed
cd ..

# Start concurrent development servers
npm run dev
```

- Public Portal: `http://localhost:3000`
- Admin Dashboard: `http://localhost:3000/admin`
- REST API Service: `http://localhost:5000/api/v1`
