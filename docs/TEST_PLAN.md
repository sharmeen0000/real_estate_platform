# Quality Assurance & Testing Plan (TEST_PLAN.md)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Testing Frameworks:** Jest / Supertest (Backend Integration & Unit), Playwright (E2E Browser Automation)  

---

### 1. Test Strategy Overview

The testing strategy guarantees that every business requirement (especially the core property-to-lead business cycle) is verified programmatically:

```mermaid
graph TD
    subgraph Test_Pyramid [Testing Hierarchy]
        E2E["End-to-End Tests (Playwright)\n- Full Property $\\rightarrow$ Lead $\\rightarrow$ CRM Flow\n- Filter Interactions & Mobile Responsiveness"]
        Integration["Integration API Tests (Supertest + Jest)\n- REST Endpoints, DB Transactions, Auth Guards\n- Rate Limiting & Validation Checks"]
        Unit["Unit Tests (Jest / TypeScript)\n- Slugify, Currency Formatters, Zod Schemas\n- RBAC Permission Calculators"]
    end
```

---

### 2. Critical Path Workflow Test (The Golden Business Loop)

#### Test Suite: `tests/integration/property-to-lead-workflow.test.ts`
This test programmatically validates the uninterrupted lifecycle of a property listing and customer inquiry:

```typescript
describe('Critical Business Workflow: Property Lifecycle to Lead Conversion', () => {
  let adminToken: string;
  let testPropertyId: string;
  let testPropertySlug: string;
  let testLeadId: string;

  // Step 1: Admin Authentication
  test('Step 1: Admin logs in successfully and receives JWT token', async () => {
    // Assert 200 OK and valid JWT token returned
  });

  // Step 2: Create Draft Property
  test('Step 2: Admin creates a new draft property', async () => {
    // POST /api/v1/admin/properties with title, price, location, specs
    // Assert publicationStatus === 'DRAFT'
  });

  // Step 3: Verify Draft is Inaccessible to Public
  test('Step 3: Public search and direct slug URL return 404/Empty for Draft property', async () => {
    // GET /api/v1/public/properties?search=DraftPropertyTitle => Returns 0 items
    // GET /api/v1/public/properties/:slug => Returns 404 Not Found
  });

  // Step 4: Admin Publishes Property
  test('Step 4: Admin transitions status to PUBLISHED', async () => {
    // PATCH /api/v1/admin/properties/:id/status { publicationStatus: 'PUBLISHED' }
    // Assert 200 OK and status updated
  });

  // Step 5: Verify Public Discovery
  test('Step 5: Public search finds the published property and returns detail specifications', async () => {
    // GET /api/v1/public/properties/:slug => Returns 200 OK with full specs and gallery
  });

  // Step 6: Public Visitor Submits Inquiry
  test('Step 6: Visitor submits inquiry with name, email, phone, and message', async () => {
    // POST /api/v1/public/leads with valid payload linked to testPropertyId
    // Assert 201 Created and reference code generated (e.g. LD-XXXXX)
  });

  // Step 7: Verify Database Persistence & Foreign Key Association
  test('Step 7: Lead is verified in MySQL with status NEW and correct propertyId link', async () => {
    // Query MySQL leads table directly via Prisma Client
    // Assert lead exists, propertyId matches, and status is NEW
  });

  // Step 8: Admin Lead Triage & Agent Assignment
  test('Step 8: Admin views lead in CRM inbox and assigns it to an agent', async () => {
    // PATCH /api/v1/admin/leads/:leadId/assign { agentId: 'agent-1' }
    // Assert lead assignedAgentId updated and activity logged
  });

  // Step 9: Agent Status Progression & Activity Note
  test('Step 9: Agent records follow-up note and transitions status to QUALIFIED', async () => {
    // POST /api/v1/admin/leads/:leadId/activities
    // PATCH /api/v1/admin/leads/:leadId/status { status: 'QUALIFIED' }
    // Assert status updated and activity count is 2
  });

  // Step 10: Property Status Update to SOLD & Public Verification
  test('Step 10: Admin marks property as SOLD; public listing reflects SOLD status and disables inquiries', async () => {
    // PATCH /api/v1/admin/properties/:id/status { availabilityStatus: 'SOLD' }
    // GET /api/v1/public/properties/:slug => Returns availabilityStatus === 'SOLD'
  });
});
```

---

### 3. Detailed Test Matrix by Module

#### 3.1 Property Inventory Management
| Test Case ID | Test Description | Expected Result |
| :--- | :--- | :--- |
| **TC-PROP-01** | Create property with missing required fields (e.g. price, title). | Returns `400 Bad Request` with field-level Zod error messages. |
| **TC-PROP-02** | Create property with duplicate title. | Slug generator automatically appends unique suffix (e.g., `-2`) to maintain unique index. |
| **TC-PROP-03** | Upload invalid file type as property image (`.exe` or `.txt`). | Multer rejects upload with `400 Bad Request` ("Only JPG, PNG, and WebP are allowed"). |
| **TC-PROP-04** | Reorder property images and verify `displayOrder` sequence. | Database updates order; subsequent fetch returns images in correct sorted order. |
| **TC-PROP-05** | Unauthorized user (no JWT) attempts to create/edit property. | Returns `401 Unauthorized`. |
| **TC-PROP-06** | Agent role attempts to delete a property. | Returns `403 Forbidden` (only `SUPER_ADMIN` / `ADMIN` permitted). |

#### 3.2 Lead Capture & CRM Pipeline
| Test Case ID | Test Description | Expected Result |
| :--- | :--- | :--- |
| **TC-LEAD-01** | Submit inquiry with invalid email format (e.g. `invalid-email`). | Returns `400 Bad Request` with message: "Invalid email address". |
| **TC-LEAD-02** | Submit inquiry with invalid phone number (e.g. `123`). | Returns `400 Bad Request` with message: "Phone number must be at least 10 digits". |
| **TC-LEAD-03** | Rapid duplicate clicks (5 submissions in 5 seconds from same IP). | Rate limiter triggers on 6th request with `429 Too Many Requests`. |
| **TC-LEAD-04** | Submit inquiry for a non-existent or unpublished `propertyId`. | Returns `404 Not Found` ("Listing is not eligible for public inquiries"). |
| **TC-LEAD-05** | Simulate SMTP mailer network outage during lead submission. | Lead is **safely persisted in MySQL**; API returns `201 Created` with lead reference. |

#### 3.3 Search & Catalog Filtering
| Test Case ID | Test Description | Expected Result |
| :--- | :--- | :--- |
| **TC-SRCH-01** | Filter by `purpose=FOR_RENT` and `city=Islamabad`. | Returns only listings matching both criteria with `publicationStatus=PUBLISHED`. |
| **TC-SRCH-02** | Filter by `minPrice=20000000` and `maxPrice=40000000`. | All returned listings have prices within range `[20M, 40M]`. |
| **TC-SRCH-03** | Sort by `price_desc`. | Array is strictly monotonically decreasing by `price`. |
| **TC-SRCH-04** | Request page beyond total results (e.g. `page=999`). | Returns empty array `data: []` with `meta.totalPages` preserved without crashing. |

---

### 4. End-to-End Browser Tests (Playwright)

- **`tests/e2e/search-and-filter.spec.ts`:**
  - Visits homepage, uses search bar to select "Buy" and "Lahore".
  - Verifies navigation to `/properties?purpose=FOR_SALE&city=Lahore`.
  - Verifies cards render with image, price, and title.
- **`tests/e2e/lead-submission.spec.ts`:**
  - Navigates to first property detail page.
  - Fills out inquiry form and clicks "Submit".
  - Verifies success toast notification appears with reference ID.
- **`tests/e2e/admin-crud.spec.ts`:**
  - Logs into admin dashboard at `/admin/login`.
  - Navigates to `/admin/properties/new`.
  - Creates a test property, verifies it appears in `/admin/properties` table.

---

### 5. Automated Build & Quality Gate Commands

```bash
# 1. TypeScript Strict Typecheck (Zero Errors Allowed)
npm run typecheck

# 2. Linting & Formatting Check
npm run lint

# 3. Backend Unit & Integration Tests
npm run test:backend

# 4. End-to-End Playwright Automation
npm run test:e2e

# 5. Production Next.js & Express Build Validation
npm run build
```
