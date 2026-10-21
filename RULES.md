# Engineering Rules & Guidelines (RULES.md)
## ApnaProperty — Production-Ready Real Estate & Lead Platform

**Document Version:** 1.0.0  
**Status:** Mandatory Engineering Standard (Applies to all agents, developers, and AI assistants)  

---

### A. Existing Work Protection

1. **Inspect Before Modifying:** Always inspect existing code, directory structure, and configuration before making changes. Never assume file paths, dependencies, or conventions without verifying them in the workspace.
2. **Preserve Working Architecture:** Preserve approved architecture, established interfaces, and functioning code. Do not refactor or rewrite working systems unnecessarily.
3. **Targeted Changes:** Prefer minimal, surgical, and well-justified code edits over large-scale replacements.
4. **Zero Destructive Actions Without Approval:** Never delete, overwrite, or discard existing work, database schemas, or persistent volumes without an explicit reason and approval where required.
5. **No Redundant Bloat:** Do not introduce unnecessary abstractions, duplicate implementations, placeholder files without responsibilities, or unused external libraries.

---

### B. Documentation and Source of Truth

The project maintains a single, cohesive documentation suite. Each document has a specific, authoritative scope:

| Document | Authoritative Scope & Responsibility |
| :--- | :--- |
| [**RULES.md**](file:///d:/personal%20project/realestate/RULES.md) | Mandatory engineering rules, development constraints, and AI workflow protocol. |
| [**docs/TECH.md**](file:///d:/personal%20project/realestate/docs/TECH.md) | Authoritative technology stack inventory, approved library versions, and compatibility constraints. |
| [**docs/PRD.md**](file:///d:/personal%20project/realestate/docs/PRD.md) | Business objectives, user personas, functional requirements (FR-001–FR-017), NFRs, and acceptance criteria. |
| [**docs/TRD.md**](file:///d:/personal%20project/realestate/docs/TRD.md) | Technical behavior, security safeguards, performance targets, API integration, and reliability. |
| [**docs/APP_FLOW.md**](file:///d:/personal%20project/realestate/docs/APP_FLOW.md) | Application journeys, state transitions, edge case handling, and Mermaid sequence diagrams. |
| [**docs/ARCHITECTURE.md**](file:///d:/personal%20project/realestate/docs/ARCHITECTURE.md) | System boundaries, layer responsibilities, data flow, and Architecture Decision Records (ADRs). |
| [**docs/DATABASE.md**](file:///d:/personal%20project/realestate/docs/DATABASE.md) | Relational schema, ER diagram, foreign key constraints, composite indexes, and Prisma models. |
| [**docs/API_SPEC.md**](file:///d:/personal%20project/realestate/docs/API_SPEC.md) | REST API endpoint contracts, query parameters, request/response bodies, Zod rules, and HTTP status codes. |
| [**docs/UI_UX_SPEC.md**](file:///d:/personal%20project/realestate/docs/UI_UX_SPEC.md) | Luxury brand visual identity, typography scales, color tokens, responsive breakpoints, and motion guidelines. |
| [**docs/COMPONENT_ARCHITECTURE.md**](file:///d:/personal%20project/realestate/docs/COMPONENT_ARCHITECTURE.md) | Component hierarchy, client vs. server boundaries, shadcn UI primitives, and TypeScript prop interfaces. |
| [**docs/PROJECT_STRUCTURE.md**](file:///d:/personal%20project/realestate/docs/PROJECT_STRUCTURE.md) | Monorepo folder layout, naming conventions, and file organization rules. |
| [**docs/IMPLEMENTATION_PLAN.md**](file:///d:/personal%20project/realestate/docs/IMPLEMENTATION_PLAN.md) | Phased development roadmap, module dependencies, acceptance gates, and status tracking. |
| [**docs/TEST_PLAN.md**](file:///d:/personal%20project/realestate/docs/TEST_PLAN.md) | Quality assurance strategy, unit/integration suites, Playwright E2E tests, and the golden workflow loop. |
| [**docs/DEPLOYMENT.md**](file:///d:/personal%20project/realestate/docs/DEPLOYMENT.md) | Environment configuration, Docker Compose setup, Hostinger VPS provisioning, Nginx, PM2, and backup automation. |
| [**README.md**](file:///d:/personal%20project/realestate/README.md) | High-level system overview, documentation index, and local quickstart instructions. |

*Rule:* If two documents appear to conflict, identify the contradiction, report it, and resolve it transparently. Never silently deviate from approved requirements or technology choices.

---

### C. Approved Technology Stack

Strictly adhere to [**docs/TECH.md**](file:///d:/personal%20project/realestate/docs/TECH.md). The approved core stack comprises:

- **Frontend:**
  - Next.js 15+ (App Router, Server Components & Client Islands).
  - React.js 19/18.
  - TypeScript 5+ (Strict mode).
  - Tailwind CSS (Utility-first styling with custom luxury tokens).
  - shadcn/ui (Accessible Radix UI component primitives).
  - Motion for React / framer-motion (Fluid micro-interactions and transitions).
  - lucide-react (Standardized vector iconography).
  - Three.js + React Three Fiber (Selected featured 3D property previews with photo fallbacks).
- **Backend & Database:**
  - Node.js (v24 runtime detected) & Express.js with TypeScript.
  - MySQL 8.0+ (ACID InnoDB storage engine with strict foreign keys and composite search indexes).
  - Prisma ORM 6.x (Type-safe data access, automated schema migrations, zero-injection queries).
  - bcryptjs (One-way password hashing with work factor 12).
  - Zod (Runtime validation for both client forms and server API payloads).
  - Multer & Sharp (Image upload pipeline with automated WebP conversion).
  - Nodemailer (Transactional email notifications via SMTP).

*Rule:* Do not install alternative UI component libraries, alternative state-management systems, alternative ORMs, or NoSQL databases without explicit approval.

---

### D. Architecture and Code Quality

1. **Clear System Boundaries:** Strictly maintain the decoupled boundaries between `frontend/` (Next.js), `backend/` (Express API), and `database/` (Prisma/MySQL).
2. **Layered Responsibilities:** Presentation, business domain services, data access (repositories), and middleware validation must remain cleanly separated.
3. **Strict Type Safety:** All code must pass `tsc --noEmit` with zero type errors. Do not use `any` as an escape hatch; define explicit TypeScript interfaces or infer types from Zod schemas and Prisma models.
4. **No Mock Data in Production Code:** The platform must operate against real MySQL data. Never substitute hardcoded arrays for live search filtering or real-time admin analytics. Any development fixture data must reside exclusively in clearly identified seed files (`database/seed/`).
5. **DRY & Reusability:** Avoid duplicating business logic between frontend and backend. The backend is the single source of truth for business validation, pricing calculations, and publication state enforcement.

---

### E. Security and Data Integrity

1. **Server-Side Enforcement:** Never rely solely on frontend UI disabling or client-side checks for security. All protected routes must enforce JWT authentication and role-based access control (`SUPER_ADMIN`, `ADMIN`, `AGENT`) in Express middleware.
2. **Zero Password Leakage:** Passwords must be hashed using `bcryptjs` (12 rounds) and strictly excluded from database selects (`select: { passwordHash: false }`). Never log passwords, tokens, or personal identifiers.
3. **Secret Isolation:** All credentials, JWT keys, database URLs, and SMTP passwords must reside exclusively in environment variables (`.env`). Commit only `.env.example` with sanitized placeholders.
4. **Input Sanitization & Rate Limiting:** All inbound payloads must be parsed via Zod. Inbound inquiry and login endpoints must be shielded with IP-based rate limiters to prevent spam and credential stuffing.
5. **No Destructive Operations Without Confirmation:** Database resets (`prisma migrate reset`), dropping tables, or wiping volumes must never be run in production or on databases containing verified business records.

---

### F. Database and Media Rules

1. **Schema Evolution:** All MySQL schema modifications must be executed through Prisma migrations (`prisma migrate dev` for local dev; `prisma migrate deploy` for staging/production). Zero manual production schema editing.
2. **Local MySQL Environment:** Local development must utilize **Docker Compose** (`docker-compose.yml`) running `mysql:8.0` with a persistent named volume (`mysql_data`).
3. **Media Storage Pipeline:**
   - **Default Local Driver:** Property images are uploaded via Multer, transcoded into optimized multi-resolution WebP formats using Sharp, and stored locally under `backend/uploads/properties/`.
   - **Static Delivery:** Permitted uploaded media is served through Express static middleware (`/uploads`).
   - **Modular Abstraction:** Storage operations must implement an `IStorageService` interface to ensure seamless one-line migration to cloud object storage (AWS S3 / Cloudinary) when production credentials are configured.
4. **Data Protection:** Leads and viewing appointments must be stored atomically with database-level referential integrity linking to properties and agents.

---

### G. Design and Accessibility

1. **Bespoke Luxury Visual Identity:** Adhere to the *ApnaProperty* design philosophy outlined in [**docs/UI_UX_SPEC.md**](file:///d:/personal%20project/realestate/docs/UI_UX_SPEC.md) (Deep Obsidian `#0B0F17`, Midnight Slate `#111827`, Warm Champagne Gold `#C5A059`, Emerald Success `#10B981`).
2. **Responsive Fluidity:** Both the public web portal and the admin CRM must render flawlessly across mobile (`375px`), tablet (`768px`), desktop (`1024px`), and ultra-wide screens (`1536px`).
3. **Accessibility (WCAG 2.1 AA):** All interactive elements must support keyboard navigation, clear visible focus rings, explicit ARIA labels, semantic HTML structure, and sufficient color contrast ratios.
4. **Motion Restraint:** Animations built with `framer-motion` must remain subtle, purposeful, and non-blocking. Always respect `prefers-reduced-motion: reduce`.
5. **Progressive 3D Enhancement:** Three.js / React Three Fiber is reserved for selected premier listings and must feature an automatic, instant fallback to optimized photography and floor plans if WebGL is unavailable or slow.

---

### H. Testing and Quality Verification

1. **The Primary Business Loop:** Every phase must protect and verify the core real estate workflow:
   $$\text{Admin creates property} \longrightarrow \text{Saved in MySQL} \longrightarrow \text{Published} \longrightarrow \text{Public search discovers it} \longrightarrow \text{Visitor submits lead} \longrightarrow \text{Saved in MySQL} \longrightarrow \text{Admin notified} \longrightarrow \text{Agent assigned & updates CRM}$$
2. **Verification Gates:** Before claiming a task or phase is complete:
   - Run TypeScript type checks (`npm run typecheck`).
   - Run linting and code formatting checks (`npm run lint`).
   - Run relevant integration and E2E tests (`npm run test:backend`, `npm run test:e2e`).
   - Run production build verification (`npm run build`).
3. **Honest Reporting:** Never mark a feature as completed merely because UI markup was written. Test success, validation rejection, loading, and error states before declaring completion.

---

### I. AI Workflow Protocol

When implementing tasks or phases across this codebase, all AI agents must follow this disciplined loop:

1. **Read & Align:** Review `RULES.md` and the relevant specification document before writing code.
2. **Audit Workspace:** Inspect the existing file tree and runtime environment.
3. **Identify Scope & Dependencies:** Define the exact files to be created or modified; verify package compatibility.
4. **Execute Incrementally:** Implement focused, modular changes following established patterns.
5. **Verify Rigorously:** Run type checks, tests, and builds to confirm zero regressions.
6. **Transparent Reporting:** Document all modified files, executed commands, test results, and any open questions.
7. **Approval Gate:** Stop and await user approval before initiating new phases or major architectural decisions.
