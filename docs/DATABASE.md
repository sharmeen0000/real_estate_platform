# Relational Database Design Specification (DATABASE.md)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Target Engine:** MySQL 8.0+ (InnoDB)  
**ORM:** Prisma ORM 6.x  

---

### 1. Entity-Relationship Overview

```mermaid
erDiagram
    USERS ||--o{ PROPERTIES : "lists / manages"
    USERS ||--o{ LEADS : "assigned to"
    USERS ||--o{ APPOINTMENTS : "assigned to"
    USERS ||--o{ AUDIT_LOGS : "performed"
    USERS ||--o{ LEAD_ACTIVITIES : "logged"
    USERS ||--o{ REFRESH_TOKENS : "owns sessions"

    LOCATIONS ||--o{ PROPERTIES : "situated in"
    PROPERTY_CATEGORIES ||--o{ PROPERTIES : "categorizes"
    DEVELOPMENTS ||--o{ PROPERTIES : "belongs to"

    PROPERTIES ||--o{ PROPERTY_IMAGES : "has media"
    PROPERTIES ||--o{ PROPERTY_AMENITY_MAPPINGS : "features"
    AMENITIES ||--o{ PROPERTY_AMENITY_MAPPINGS : "associated with"
    PROPERTIES ||--o{ LEADS : "receives"
    PROPERTIES ||--o{ APPOINTMENTS : "scheduled for"

    LEADS ||--o{ LEAD_ACTIVITIES : "tracks timeline"
    LEADS ||--o{ APPOINTMENTS : "schedules"

    USERS {
        string id PK
        string email UK
        string passwordHash
        string fullName
        string phone
        string avatarUrl
        enum role "SUPER_ADMIN | ADMIN | AGENT"
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    LOCATIONS {
        string id PK
        string city
        string area
        string society
        string slug UK
        decimal latitude
        decimal longitude
        datetime createdAt
    }

    PROPERTY_CATEGORIES {
        string id PK
        string name UK
        string slug UK
        enum parentType "RESIDENTIAL | COMMERCIAL | PLOT"
        string icon
        string description
    }

    DEVELOPMENTS {
        string id PK
        string name
        string slug UK
        string developerName
        text description
        string bannerImage
        datetime createdAt
    }

    PROPERTIES {
        string id PK
        string referenceCode UK
        string slug UK
        string title
        text description
        decimal price
        enum purpose "FOR_SALE | FOR_RENT"
        enum publicationStatus "DRAFT | PUBLISHED | ARCHIVED"
        enum availabilityStatus "AVAILABLE | UNDER_OFFER | RESERVED | SOLD | RENTED"
        int bedrooms
        int bathrooms
        decimal areaSize
        enum areaUnit "MARLA | SQFT | SQYD | KANAL"
        string address
        string locationId FK
        string categoryId FK
        string developmentId FK
        string listingAgentId FK
        boolean isFeatured
        string virtualTour3dUrl
        datetime createdAt
        datetime updatedAt
    }

    PROPERTY_IMAGES {
        string id PK
        string propertyId FK
        string originalUrl
        string mediumUrl
        string thumbnailUrl
        int displayOrder
        boolean isPrimary
        string caption
        datetime createdAt
    }

    AMENITIES {
        string id PK
        string name UK
        string slug UK
        string category "GENERAL | SECURITY | LEISURE"
        string iconName
    }

    PROPERTY_AMENITY_MAPPINGS {
        string propertyId PK,FK
        string amenityId PK,FK
    }

    LEADS {
        string id PK
        string referenceCode UK
        string propertyId FK
        string assignedAgentId FK
        string fullName
        string email
        string phone
        text message
        enum status "NEW | CONTACTED | QUALIFIED | VIEWING_SCHEDULED | NEGOTIATION | WON | LOST"
        enum priority "LOW | MEDIUM | HIGH | URGENT"
        string source
        string lostReason
        datetime nextFollowUpDate
        datetime createdAt
        datetime updatedAt
    }

    LEAD_ACTIVITIES {
        string id PK
        string leadId FK
        string agentId FK
        enum activityType "INQUIRY_CREATED | CALL | WHATSAPP | EMAIL | NOTE | STATUS_CHANGE"
        text notes
        datetime createdAt
    }

    APPOINTMENTS {
        string id PK
        string referenceCode UK
        string leadId FK
        string propertyId FK
        string agentId FK
        datetime scheduledDateTime
        enum appointmentType "IN_PERSON | VIRTUAL_CALL"
        enum status "REQUESTED | CONFIRMED | RESCHEDULED | COMPLETED | CANCELLED"
        text visitorNotes
        text agentNotes
        datetime createdAt
        datetime updatedAt
    }

    NOTIFICATIONS {
        string id PK
        string recipientUserId FK
        string title
        string message
        string actionUrl
        boolean isRead
        datetime createdAt
    }

    AUDIT_LOGS {
        string id PK
        string userId FK
        string action
        string entityName
        string entityId
        json oldValues
        json newValues
        string ipAddress
        datetime createdAt
    }

    SITE_SETTINGS {
        string id PK
        string key UK
        text value
        string description
        datetime updatedAt
    }

    REFRESH_TOKENS {
        string id PK
        string userId FK
        string tokenHash UK
        string familyId
        boolean isRevoked
        datetime expiresAt
        datetime createdAt
        datetime updatedAt
    }
```

---

### 2. Detailed Data Dictionary

#### 2.1 Properties Table (`properties`)
- `id`: `VARCHAR(36)` (UUID v4), Primary Key.
- `referenceCode`: `VARCHAR(16)` (e.g., `PK-10492`), Unique, Indexed.
- `slug`: `VARCHAR(255)`, Unique, Indexed for public detail routes.
- `title`: `VARCHAR(255)`, Not Null.
- `description`: `TEXT`, Not Null.
- `price`: `DECIMAL(14, 2)`, Not Null, Indexed for range queries.
- `purpose`: `ENUM('FOR_SALE', 'FOR_RENT')`, Not Null, Indexed.
- `publicationStatus`: `ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED')`, Not Null, Indexed.
- `availabilityStatus`: `ENUM('AVAILABLE', 'UNDER_OFFER', 'RESERVED', 'SOLD', 'RENTED')`, Not Null, Indexed.
- `bedrooms`: `TINYINT UNSIGNED`, Nullable (not applicable for plots/commercial spaces).
- `bathrooms`: `TINYINT UNSIGNED`, Nullable.
- `areaSize`: `DECIMAL(10, 2)`, Not Null.
- `areaUnit`: `ENUM('MARLA', 'SQFT', 'SQYD', 'KANAL')`, Not Null.
- `address`: `VARCHAR(255)`, Not Null.
- `locationId`: `VARCHAR(36)`, Foreign Key $\rightarrow$ `locations(id)`, On Delete Restrict.
- `categoryId`: `VARCHAR(36)`, Foreign Key $\rightarrow$ `property_categories(id)`, On Delete Restrict.
- `developmentId`: `VARCHAR(36)`, Nullable, Foreign Key $\rightarrow$ `developments(id)`, On Delete Set Null.
- `listingAgentId`: `VARCHAR(36)`, Nullable, Foreign Key $\rightarrow$ `users(id)`, On Delete Set Null.
- `isFeatured`: `BOOLEAN`, Default `false`, Indexed.
- `virtualTour3dUrl`: `VARCHAR(500)`, Nullable (Path to GLTF/GLB or 3D viewer asset).
- `createdAt`: `TIMESTAMP`, Default `CURRENT_TIMESTAMP`, Indexed.
- `updatedAt`: `TIMESTAMP`, Default `CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`.

#### 2.2 Leads Table (`leads`)
- `id`: `VARCHAR(36)` (UUID v4), Primary Key.
- `referenceCode`: `VARCHAR(16)` (e.g., `LD-84910`), Unique, Indexed.
- `propertyId`: `VARCHAR(36)`, Nullable, Foreign Key $\rightarrow$ `properties(id)`, On Delete Set Null.
- `assignedAgentId`: `VARCHAR(36)`, Nullable, Foreign Key $\rightarrow$ `users(id)`, On Delete Set Null, Indexed.
- `fullName`: `VARCHAR(120)`, Not Null.
- `email`: `VARCHAR(180)`, Not Null, Indexed.
- `phone`: `VARCHAR(30)`, Not Null, Indexed.
- `message`: `TEXT`, Not Null.
- `status`: `ENUM('NEW', 'CONTACTED', 'QUALIFIED', 'VIEWING_SCHEDULED', 'NEGOTIATION', 'WON', 'LOST')`, Default `'NEW'`, Indexed.
- `priority`: `ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT')`, Default `'MEDIUM'`, Indexed.
- `source`: `VARCHAR(50)`, Default `'WEBSITE_INQUIRY'`.
- `lostReason`: `VARCHAR(255)`, Nullable.
- `nextFollowUpDate`: `DATETIME`, Nullable, Indexed for CRM task alerts.
- `createdAt`: `TIMESTAMP`, Default `CURRENT_TIMESTAMP`, Indexed.
- `updatedAt`: `TIMESTAMP`, Default `CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`.

---

### 3. Critical Query Indexes

To ensure sub-100ms response times at scale:
1. **Public Catalog Search Index:**
   ```sql
   CREATE INDEX idx_properties_public_search 
   ON properties (publicationStatus, purpose, categoryId, locationId, price);
   ```
2. **Featured Showcase Index:**
   ```sql
   CREATE INDEX idx_properties_featured 
   ON properties (publicationStatus, isFeatured, createdAt DESC);
   ```
3. **Admin CRM Lead Triage Index:**
   ```sql
   CREATE INDEX idx_leads_agent_status 
   ON leads (assignedAgentId, status, nextFollowUpDate);
   ```
4. **Duplicate Lead Submission Guard Index:**
   ```sql
   CREATE INDEX idx_leads_dedup 
   ON leads (phone, propertyId, createdAt);
   ```

---

### 4. Prisma Schema Definition (`schema.prisma`)

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  SUPER_ADMIN
  ADMIN
  AGENT
}

enum Purpose {
  FOR_SALE
  FOR_RENT
}

enum PublicationStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}

enum AvailabilityStatus {
  AVAILABLE
  UNDER_OFFER
  RESERVED
  SOLD
  RENTED
}

enum AreaUnit {
  MARLA
  SQFT
  SQYD
  KANAL
}

enum LeadStatus {
  NEW
  CONTACTED
  QUALIFIED
  VIEWING_SCHEDULED
  NEGOTIATION
  WON
  LOST
}

enum LeadPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

enum ActivityType {
  INQUIRY_CREATED
  CALL
  WHATSAPP
  EMAIL
  NOTE
  STATUS_CHANGE
}

enum AppointmentStatus {
  REQUESTED
  CONFIRMED
  RESCHEDULED
  COMPLETED
  CANCELLED
}

enum AppointmentType {
  IN_PERSON
  VIRTUAL_CALL
}

model User {
  id           String        @id @default(uuid())
  email        String        @unique
  passwordHash String
  fullName     String
  phone        String?
  avatarUrl    String?
  role         Role          @default(AGENT)
  isActive     Boolean       @default(true)
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  properties   Property[]
  leads        Lead[]
  appointments Appointment[]
  activities   LeadActivity[]
  auditLogs    AuditLog[]
  notifications Notification[]
  refreshTokens RefreshToken[]

  @@map("users")
}

model Location {
  id        String     @id @default(uuid())
  city      String
  area      String
  society   String?
  slug      String     @unique
  latitude  Decimal?   @db.Decimal(10, 8)
  longitude Decimal?   @db.Decimal(11, 8)
  createdAt DateTime   @default(now())

  properties Property[]

  @@unique([city, area, society])
  @@map("locations")
}

model PropertyCategory {
  id          String     @id @default(uuid())
  name        String     @unique
  slug        String     @unique
  parentType  String     // RESIDENTIAL, COMMERCIAL, PLOT
  icon        String?
  description String?

  properties  Property[]

  @@map("property_categories")
}

model Development {
  id            String     @id @default(uuid())
  name          String
  slug          String     @unique
  developerName String?
  description   String?    @db.Text
  bannerImage   String?
  createdAt     DateTime   @default(now())

  properties    Property[]

  @@map("developments")
}

model Property {
  id                 String             @id @default(uuid())
  referenceCode      String             @unique
  slug               String             @unique
  title              String
  description        String             @db.Text
  price              Decimal            @db.Decimal(14, 2)
  purpose            Purpose
  publicationStatus  PublicationStatus  @default(DRAFT)
  availabilityStatus AvailabilityStatus @default(AVAILABLE)
  bedrooms           Int?
  bathrooms          Int?
  areaSize           Decimal            @db.Decimal(10, 2)
  areaUnit           AreaUnit           @default(MARLA)
  address            String

  locationId         String
  location           Location           @relation(fields: [locationId], references: [id], onDelete: Restrict)

  categoryId         String
  category           PropertyCategory   @relation(fields: [categoryId], references: [id], onDelete: Restrict)

  developmentId      String?
  development        Development?       @relation(fields: [developmentId], references: [id], onDelete: SetNull)

  listingAgentId     String?
  listingAgent       User?              @relation(fields: [listingAgentId], references: [id], onDelete: SetNull)

  isFeatured         Boolean            @default(false)
  virtualTour3dUrl   String?
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt

  images             PropertyImage[]
  amenities          PropertyAmenityMapping[]
  leads              Lead[]
  appointments       Appointment[]

  @@index([publicationStatus, purpose, categoryId, locationId, price])
  @@index([publicationStatus, isFeatured, createdAt])
  @@map("properties")
}

model PropertyImage {
  id           String    @id @default(uuid())
  propertyId   String
  property     Property  @relation(fields: [propertyId], references: [id], onDelete: Cascade)
  originalUrl  String
  mediumUrl    String?
  thumbnailUrl String?
  displayOrder Int       @default(0)
  isPrimary    Boolean   @default(false)
  caption      String?
  createdAt    DateTime  @default(now())

  @@index([propertyId, displayOrder])
  @@map("property_images")
}

model Amenity {
  id        String                   @id @default(uuid())
  name      String                   @unique
  slug      String                   @unique
  category  String                   // GENERAL, SECURITY, LEISURE
  iconName  String?

  properties PropertyAmenityMapping[]

  @@map("amenities")
}

model PropertyAmenityMapping {
  propertyId String
  amenityId  String

  property   Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)
  amenity    Amenity  @relation(fields: [amenityId], references: [id], onDelete: Cascade)

  @@id([propertyId, amenityId])
  @@map("property_amenity_mappings")
}

model Lead {
  id               String         @id @default(uuid())
  referenceCode    String         @unique
  propertyId       String?
  property         Property?      @relation(fields: [propertyId], references: [id], onDelete: SetNull)
  assignedAgentId  String?
  assignedAgent    User?          @relation(fields: [assignedAgentId], references: [id], onDelete: SetNull)
  fullName         String
  email            String
  phone            String
  message          String         @db.Text
  status           LeadStatus     @default(NEW)
  priority         LeadPriority   @default(MEDIUM)
  source           String         @default("WEBSITE_INQUIRY")
  lostReason       String?
  nextFollowUpDate DateTime?
  createdAt        DateTime       @default(now())
  updatedAt        DateTime       @updatedAt

  activities       LeadActivity[]
  appointments     Appointment[]

  @@index([status, assignedAgentId])
  @@index([phone, propertyId, createdAt])
  @@map("leads")
}

model LeadActivity {
  id           String       @id @default(uuid())
  leadId       String
  lead         Lead         @relation(fields: [leadId], references: [id], onDelete: Cascade)
  agentId      String?
  agent        User?        @relation(fields: [agentId], references: [id], onDelete: SetNull)
  activityType ActivityType
  notes        String       @db.Text
  createdAt    DateTime     @default(now())

  @@index([leadId, createdAt])
  @@map("lead_activities")
}

model Appointment {
  id                String            @id @default(uuid())
  referenceCode     String            @unique
  leadId            String?
  lead              Lead?             @relation(fields: [leadId], references: [id], onDelete: SetNull)
  propertyId        String?
  property          Property?         @relation(fields: [propertyId], references: [id], onDelete: SetNull)
  agentId           String?
  agent             User?             @relation(fields: [agentId], references: [id], onDelete: SetNull)
  scheduledDateTime DateTime
  appointmentType   AppointmentType   @default(IN_PERSON)
  status            AppointmentStatus @default(REQUESTED)
  visitorNotes      String?           @db.Text
  agentNotes        String?           @db.Text
  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  @@index([scheduledDateTime, status])
  @@map("appointments")
}

model Notification {
  id              String   @id @default(uuid())
  recipientUserId String
  recipientUser   User     @relation(fields: [recipientUserId], references: [id], onDelete: Cascade)
  title           String
  message         String   @db.Text
  actionUrl       String?
  isRead          Boolean  @default(false)
  createdAt       DateTime @default(now())

  @@index([recipientUserId, isRead])
  @@map("notifications")
}

model AuditLog {
  id         String   @id @default(uuid())
  userId     String?
  user       User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  action     String
  entityName String
  entityId   String
  oldValues  Json?
  newValues  Json?
  ipAddress  String?
  createdAt  DateTime @default(now())

  @@index([entityName, entityId])
  @@index([userId, createdAt])
  @@map("audit_logs")
}

model SiteSetting {
  id          String   @id @default(uuid())
  key         String   @unique
  value       String   @db.Text
  description String?
  updatedAt   DateTime @updatedAt

  @@map("site_settings")
}

model RefreshToken {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokenHash String   @unique @db.VarChar(64)
  familyId  String   @db.VarChar(36)
  isRevoked Boolean  @default(false)
  expiresAt DateTime
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([userId, isRevoked])
  @@index([familyId])
  @@map("refresh_tokens")
}
```

---

### 5. Migration & Seeding Strategy

1. **Development Migrations:** Executed via `npx prisma migrate dev --name init_realestate_schema`.
2. **Production Migrations:** Executed via `npx prisma migrate deploy` in CI/CD pipeline or deployment script.
3. **Safe Seeding (`database/seed/`):**
   - Creates root `SUPER_ADMIN` with bcrypt hashed password.
   - Populates core categories (Houses, Apartments, Plots, Offices, Commercial).
   - Populates location taxonomy (Major cities, areas, DHA phases, Bahria Town sectors).
   - Seeds 20+ realistic properties with high-definition Unsplash architectural imagery, specs, and amenity links.
   - Production seed scripts check if data already exists to strictly avoid overwriting real agency data.
