# Application Flows & User Journeys (APP_FLOW.md)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Status:** Approved / Foundation Stage  

---

### 1. High-Level System Workflow Diagram

The primary operational lifecycle connecting the public web portal with the administrative CRM:

```mermaid
flowchart TD
    subgraph Admin_Lifecycle [Admin & Inventory Lifecycle]
        A1([Admin logs in via /admin/login]) --> A2[Admin drafts new Property]
        A2 --> A3[Uploads & reorders media, sets specs]
        A3 --> A4{Validate all required fields?}
        A4 -- No --> A3
        A4 -- Yes --> A5[Set status to PUBLISHED]
        A5 --> A6[(Persist in MySQL via Prisma)]
    end

    subgraph Public_Lifecycle [Public Discovery & Conversion]
        P1([Visitor lands on Homepage]) --> P2[Search by Purpose, City, Price, Beds]
        P2 --> P3[API queries published listings in MySQL]
        P3 --> P4[Visitor views Property Detail Page]
        P4 --> P5{Visitor Action}
        P5 -- Send Inquiry --> P6[Fill Inquiry Form]
        P5 -- Book Viewing --> P7[Select Viewing Date & Slot]
        P5 -- WhatsApp --> P8[Direct WhatsApp with Property Ref]
    end

    subgraph CRM_Lifecycle [Lead Management & Operations]
        L1[Backend validates input & rate limits] --> L2[(Store Lead in MySQL)]
        L2 --> L3[Create Lead Activity & System Notification]
        L3 --> L4[Send Agent Email Alert via SMTP]
        L4 --> L5[Lead appears in Admin CRM inbox]
        L5 --> L6[Admin assigns Lead to Agent]
        L6 --> L7[Agent contacts customer via Phone/WhatsApp]
        L7 --> L8[Agent logs Activity & sets Next Follow-up]
        L8 --> L9{Pipeline Outcome}
        L9 -- Deal Closed --> L10[Mark Lead WON & Property SOLD/RENTED]
        L9 -- Not Interested --> L11[Mark Lead LOST with reason]
    end

    A6 -.-> P3
    P6 --> L1
    P7 --> L1
```

---

### 2. Detailed User Journeys

#### 2.1 Journey 1: First-Time Visitor & Search Discovery
```mermaid
sequenceDiagram
    autonumber
    actor Visitor
    participant Browser as Next.js Client
    participant API as Express API
    participant DB as MySQL Database

    Visitor->>Browser: Enters site homepage (/)
    Browser->>API: GET /api/v1/public/featured-properties
    API->>DB: SELECT * FROM properties WHERE isFeatured=true AND publicationStatus='PUBLISHED'
    DB-->>API: Return 6 featured properties
    API-->>Browser: JSON payload
    Browser-->>Visitor: Displays Cinematic Hero + Featured listings

    Visitor->>Browser: Selects "Buy", "Lahore", "DHA", "3 Beds" & Clicks "Find Properties"
    Browser->>Browser: Navigates to /properties?purpose=FOR_SALE&city=Lahore&area=DHA&beds=3
    Browser->>API: GET /api/v1/public/properties?purpose=FOR_SALE&city=Lahore&area=DHA&beds=3&page=1
    API->>DB: SELECT properties with WHERE filters + COUNT(*)
    DB-->>API: Paginated rows + Total count
    API-->>Browser: Return listings + metadata (totalPages, count)
    Browser-->>Visitor: Renders Property Cards with badges, pricing & thumbnails
```

---

#### 2.2 Journey 2: Property Detail & Interactive 3D Showcase
```mermaid
sequenceDiagram
    autonumber
    actor Visitor
    participant Browser as Next.js Client
    participant ThreeCanvas as R3F 3D Engine
    participant API as Express API

    Visitor->>Browser: Clicks property card (/properties/grand-palace-dha-phase-5)
    Browser->>API: GET /api/v1/public/properties/grand-palace-dha-phase-5
    API-->>Browser: Full property data (specs, gallery, 3D model URL, agent info)
    
    alt 3D Model Available & WebGL Enabled
        Browser->>ThreeCanvas: Initialize Three.js Canvas & Load GLTF Asset
        ThreeCanvas-->>Visitor: Renders 3D interactive model with OrbitControls & Lighting
    else WebGL Unsupported or No 3D Asset
        Browser-->>Visitor: Renders high-resolution interactive photo gallery & floor plans
    end

    Visitor->>Browser: Interacts with Floor Plans, Lightbox Gallery & Amenities Grid
```

---

#### 2.3 Journey 3: Inquiry & Viewing Appointment Lead Capture
```mermaid
sequenceDiagram
    autonumber
    actor Visitor
    participant Browser as Next.js Client
    participant API as Express API
    participant RateLimiter as Express RateLimiter
    participant DB as MySQL Database
    participant Mailer as SMTP Notification Service

    Visitor->>Browser: Fills Inquiry/Appointment Form (Name, Phone, Email, Preferred Date)
    Visitor->>Browser: Clicks "Submit Request"
    Browser->>Browser: Client Zod schema check (format validation)
    Browser->>API: POST /api/v1/public/leads (Payload + PropertyId)
    
    API->>RateLimiter: Check IP threshold (< 5 per 15 min)
    alt Rate Limit Exceeded
        RateLimiter-->>Browser: HTTP 429 Too Many Requests
        Browser-->>Visitor: Display "Too many submissions. Please wait 15 minutes."
    else Rate Limit OK
        API->>DB: Begin Transaction:
        API->>DB: 1. INSERT INTO leads (status='NEW', referenceCode='LD-91024')
        API->>DB: 2. INSERT INTO appointments (if viewing requested)
        API->>DB: 3. INSERT INTO notifications (targetRole='ADMIN')
        API->>DB: Commit Transaction
        DB-->>API: Success
        
        API--)Mailer: Dispatch async email notification to admin & agent
        API-->>Browser: HTTP 201 Created { success: true, reference: 'LD-91024' }
        Browser-->>Visitor: Show Success Modal with reference number and follow-up ETA
    end
```

---

#### 2.4 Journey 4: Admin Property Creation & Publishing Lifecycle
```mermaid
stateDiagram-v2
    [*] --> DRAFT : Admin clicks "Add Property"
    
    state DRAFT {
        [*] --> BasicInfo : Enter Title, Slug, Price, Purpose
        BasicInfo --> MediaUpload : Upload Images & 3D model
        MediaUpload --> SpecsAmenities : Set Beds, Baths, Area, Amenities
        SpecsAmenities --> LocationMapping : Pin City, Area, Coordinates
    }

    DRAFT --> PUBLISHED : Admin verifies & clicks "Publish Listing"
    note right of PUBLISHED
        Listing is immediately discoverable in:
        - Public search catalog
        - Homepage featured slots
        - Google XML sitemap
    end note

    PUBLISHED --> UNDER_OFFER : Buyer enters active contract negotiations
    PUBLISHED --> RESERVED : Token deposit received
    UNDER_OFFER --> SOLD : Full settlement & ownership transferred
    PUBLISHED --> RENTED : Tenancy contract signed
    
    PUBLISHED --> ARCHIVED : Listing withdrawn or expired
    ARCHIVED --> DRAFT : Relist for re-marketing
    
    SOLD --> [*]
    RENTED --> [*]
```

---

#### 2.5 Journey 5: Lead Pipeline & Agent Assignment Workflow
```mermaid
flowchart LR
    A[NEW Lead Arrives] --> B{Admin Review}
    B -- Auto/Manual Assign --> C[Assigned to Agent]
    C --> D[Agent Status: CONTACTED]
    D --> E{Client Interest?}
    E -- Genuine Buyer --> F[Status: QUALIFIED]
    E -- Junk / Wrong Number --> G[Status: LOST]
    F --> H[Status: VIEWING_SCHEDULED]
    H --> I[Viewing Completed]
    I --> J[Status: NEGOTIATION]
    J -- Offer Accepted --> K[Status: WON]
    J -- Offer Rejected --> G
```

---

### 3. Edge Cases, Failures & Recovery Scenarios

| Failure Scenario | Technical Root Cause | User Impact | System Handling & Recovery Flow |
| :--- | :--- | :--- | :--- |
| **Notification SMTP Failure** | SMTP server timeout, wrong credentials, or rate limit. | Lead is submitted, but admin/agent email does not arrive immediately. | Lead persistence is **never rolled back**. Lead transaction commits in MySQL. The mailer logs error to `error.log` and marks `emailDispatched = false` in the database. Admin still sees the lead in the live CRM inbox. |
| **Direct URL Access to Unpublished Property** | User enters URL for a `DRAFT` or `ARCHIVED` property slug directly. | Public visitor should not see private inventory. | Public query includes `WHERE publicationStatus = 'PUBLISHED'`. API returns `404 Not Found`. Client renders custom luxury "Property No Longer Available" screen with links to similar active homes. |
| **Duplicate Lead Submission** | User repeatedly clicks "Submit" button due to slow connection. | Spam duplicate rows in CRM database. | Frontend disables submit button immediately upon first click with loading spinner. Backend enforces a 60-second debounce check on `(phone, propertyId)` tuples to deduplicate rapid accidental clicks. |
| **Invalid or Malformed Media Upload** | Corrupted image file, unsupported format (e.g., `.exe` or `.tiff`), or exceeds 8MB. | Upload failure. | Multer checks MIME type and file signature before writing to disk. Sharp verifies image headers. If invalid, returns `HTTP 400` with explicit error ("Only JPG, PNG, and WebP images up to 8MB are accepted"). |
| **3D Canvas Rendering Error** | Mobile device lacks WebGL2 hardware support or runs out of GPU memory. | Black canvas or crash. | R3F error boundary intercepts WebGL context errors, unmounts the canvas cleanly, and falls back to a high-resolution interactive photo gallery. |
