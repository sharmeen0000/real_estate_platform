# Component Architecture Specification (COMPONENT_ARCHITECTURE.md)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Framework:** Next.js 15+ App Router, React 19 / React 18, TypeScript Strict  

---

### 1. Component Hierarchy & Server/Client Boundary

```mermaid
graph TD
    subgraph Root_Layout [app/layout.tsx (Server Component)]
        Navbar[Navbar.tsx (Client Component - Sticky Nav, Mobile Menu)]
        MainContent[Page Content]
        Footer[Footer.tsx (Server Component - Static Links, SEO)]
        ToastProvider[ToastProvider.tsx (Client Context)]
    end

    subgraph Public_Catalog [app/properties/page.tsx (Server Component)]
        FilterBar[PropertyFilterBar.tsx (Client - URL query syncer)]
        ActiveFilters[ActiveFilterChips.tsx (Client)]
        PropertyGrid[PropertyGrid.tsx (Server - SSR cards)]
        PropertyCard[PropertyCard.tsx (Client - Hover, Favorites)]
        Pagination[PaginationControls.tsx (Client - URL page)]
    end

    subgraph Property_Detail [app/properties/[slug]/page.tsx (Server Component)]
        GallerySection[PropertyGallery.tsx (Client - Lightbox, Thumbs)]
        ThreeViewer[Property3DViewer.tsx (Client - Dynamic R3F Canvas)]
        SpecsGrid[PropertySpecs.tsx (Server)]
        AmenitiesList[AmenitiesList.tsx (Server)]
        InquiryCard[PropertyInquiryForm.tsx (Client - React Hook Form + Zod)]
        BookingModal[AppointmentBookingModal.tsx (Client Modal)]
        AgentContactCard[AgentContactCard.tsx (Server/Client)]
        SimilarProperties[SimilarProperties.tsx (Server)]
    end

    subgraph Admin_Portal [app/admin/layout.tsx (Client/Server)]
        AdminSidebar[AdminSidebar.tsx (Client - Collapsible)]
        AdminHeader[AdminHeader.tsx (Client - Profile, Notifications)]
        
        subgraph Admin_Views [Admin Feature Views]
            MetricCards[DashboardMetricCards.tsx (Server/Client)]
            LeadTable[LeadManagementTable.tsx (Client - Sorting, Status Dropdown)]
            LeadStatusModal[LeadStatusUpdateModal.tsx (Client)]
            PropertyTable[PropertyInventoryTable.tsx (Client - Bulk Actions)]
            PropertyForm[PropertyEditorForm.tsx (Client - Multi-tab Wizard)]
            ImageDropzone[MediaUploader.tsx (Client - Drag, Reorder, Primary)]
            AppointmentList[AppointmentCalendarView.tsx (Client)]
        end
    end
```

---

### 2. Core Reusable Component Contracts

#### 2.1 Public Search & Listing Components

##### `PropertyFilterBar.tsx`
- **Boundary:** `'use client'`
- **Responsibility:** Captures user search parameters (Purpose, City, Category, Price Range, Bedrooms, Bathrooms) and updates URL `searchParams` via `next/navigation` `useRouter` and `useSearchParams`.
- **Props:**
  ```typescript
  interface PropertyFilterBarProps {
    initialFilters: PropertySearchParams;
    cities: LocationOption[];
    categories: CategoryOption[];
    amenitiesList: AmenityOption[];
    compact?: boolean; // For homepage hero vs full catalog page
  }
  ```

##### `PropertyCard.tsx`
- **Boundary:** `'use client'` (for hover animations and quick click handlers)
- **Responsibility:** Displays listing snapshot, pricing badge, location, spec pills, and CTA links.
- **Props:**
  ```typescript
  interface PropertyCardProps {
    property: {
      id: string;
      referenceCode: string;
      slug: string;
      title: string;
      price: number;
      purpose: 'FOR_SALE' | 'FOR_RENT';
      availabilityStatus: 'AVAILABLE' | 'UNDER_OFFER' | 'RESERVED' | 'SOLD' | 'RENTED';
      bedrooms?: number | null;
      bathrooms?: number | null;
      areaSize: number;
      areaUnit: 'MARLA' | 'SQFT' | 'SQYD' | 'KANAL';
      location: { city: string; area: string };
      category: { name: string };
      thumbnail: string;
      isFeatured: boolean;
    };
    layout?: 'grid' | 'list';
  }
  ```

##### `PropertyGallery.tsx`
- **Boundary:** `'use client'`
- **Responsibility:** Interactive photography showcase featuring main high-res image, carousel thumbnail track, and full-screen modal lightbox with keyboard arrow navigation.
- **Props:**
  ```typescript
  interface PropertyGalleryProps {
    images: Array<{
      id: string;
      originalUrl: string;
      mediumUrl?: string | null;
      thumbnailUrl?: string | null;
      caption?: string | null;
      isPrimary: boolean;
    }>;
    title: string;
  }
  ```

##### `Property3DViewer.tsx`
- **Boundary:** `'use client'` (Lazy loaded via `next/dynamic` with `{ ssr: false }`)
- **Responsibility:** Mounts React Three Fiber canvas, loads GLTF/GLB asset, applies OrbitControls, handles camera presets and WebGL fallback.
- **Props:**
  ```typescript
  interface Property3DViewerProps {
    modelUrl: string;
    propertyTitle: string;
    fallbackImageUrl: string;
  }
  ```

#### 2.2 Conversion & Lead Components

##### `PropertyInquiryForm.tsx`
- **Boundary:** `'use client'`
- **Responsibility:** Validates inputs using `react-hook-form` + `@hookform/resolvers/zod`, sends inquiry to `/api/v1/public/leads`, manages loading state, and displays toast feedback.
- **Props:**
  ```typescript
  interface PropertyInquiryFormProps {
    propertyId: string;
    propertyReference: string;
    agentName?: string;
  }
  ```

##### `AppointmentBookingModal.tsx`
- **Boundary:** `'use client'`
- **Responsibility:** Modal dialog capturing date, time slot, appointment type (In-person or virtual call), and visitor contact info.
- **Props:**
  ```typescript
  interface AppointmentBookingModalProps {
    isOpen: boolean;
    onClose: () => void;
    propertyId: string;
    propertyTitle: string;
  }
  ```

#### 2.3 Admin & CRM Components

##### `DashboardMetricCard.tsx`
- **Responsibility:** Visual KPI metric display (total count, percentage trend, icon, status highlight).
- **Props:**
  ```typescript
  interface DashboardMetricCardProps {
    title: string;
    value: string | number;
    changePercentage?: number;
    trend?: 'up' | 'down' | 'neutral';
    icon: React.ComponentType<{ className?: string }>;
    accentColor?: 'gold' | 'emerald' | 'amber' | 'indigo';
  }
  ```

##### `PropertyEditorForm.tsx`
- **Boundary:** `'use client'`
- **Responsibility:** Tabbed or multi-step wizard for property creation/editing:
  - Step 1: Basic Information (Title, Slug, Purpose, Category, Price, Status)
  - Step 2: Location & Address (City, Area, Society, Coordinates)
  - Step 3: Specifications & Amenities (Beds, Baths, Area Size & Unit, Amenity checkboxes)
  - Step 4: Media Upload & Image Reordering (`MediaUploader.tsx`)
- **Props:**
  ```typescript
  interface PropertyEditorFormProps {
    initialData?: PropertyEditDto;
    isEditing?: boolean;
    onSubmit: (data: PropertyInputDto) => Promise<void>;
  }
  ```

##### `MediaUploader.tsx`
- **Boundary:** `'use client'`
- **Responsibility:** Multi-image drag-and-drop dropzone, upload progress indicator, drag-to-reorder grid, "Set as Thumbnail" toggle, and deletion trigger.
- **Props:**
  ```typescript
  interface MediaUploaderProps {
    images: PropertyImageDto[];
    onUpload: (files: File[]) => Promise<void>;
    onReorder: (reorderedImages: PropertyImageDto[]) => void;
    onDelete: (imageId: string) => Promise<void>;
    onSetPrimary: (imageId: string) => void;
  }
  ```

##### `LeadPipelineTable.tsx`
- **Boundary:** `'use client'`
- **Responsibility:** Paginated, sortable table of CRM inquiries with fast status toggle (`New` $\rightarrow$ `Contacted` $\rightarrow$ `Qualified` $\rightarrow$ `Viewing Scheduled` $\rightarrow$ `Negotiation` $\rightarrow$ `Won` $\rightarrow$ `Lost`), agent assign dropdown, and click-to-open drawer for full activity notes.
- **Props:**
  ```typescript
  interface LeadPipelineTableProps {
    leads: LeadListItemDto[];
    agents: AgentOptionDto[];
    onStatusChange: (leadId: string, newStatus: LeadStatus) => Promise<void>;
    onAssignAgent: (leadId: string, agentId: string) => Promise<void>;
    onOpenDetails: (leadId: string) => void;
  }
  ```

#### 2.4 UI Primitives & shadcn UI Component Layer

All fundamental atomic UI elements are built on **shadcn UI** (Radix UI primitives customized with Tailwind CSS and luxury brand tokens) with **lucide-react** iconography:

- **Dialog / Modal (`components/ui/dialog.tsx`):** Used for viewing appointment scheduling, contact agent popups, and confirmation alerts (`ConfirmationModal.tsx`). Accessible focus trap and ESC dismissal.
- **Sheet / Slide-over Drawer (`components/ui/sheet.tsx`):** Used for mobile navigation and the admin CRM lead activity drawer (`LeadDetailsDrawer.tsx`).
- **Dropdown Menu (`components/ui/dropdown-menu.tsx`):** Used for lead pipeline status transitions (`New`, `Contacted`, `Qualified`, etc.), agent assignments, and table row actions.
- **Select & Combobox (`components/ui/select.tsx`, `components/ui/command.tsx`):** Used for searchable city/location taxonomy, property category selection, and sorting options.
- **Tabs (`components/ui/tabs.tsx`):** Used for the Purpose toggle (Buy vs. Rent), property detail specification tabs, and admin dashboard views.
- **Toast / Sonner (`components/ui/sonner.tsx`):** High-polish toast notifications for lead submission confirmation, status updates, and copy-link triggers.
- **Badge (`components/ui/badge.tsx`):** Status indicators for property availability (`AVAILABLE`, `UNDER_OFFER`, `SOLD`, `RENTED`) and lead stages.
- **Skeleton (`components/ui/skeleton.tsx`):** Shimmering placeholder blocks for property cards, gallery thumbnails, and dashboard metrics.
- **Lucide Iconography:** Standardized vector icons throughout (`Bed`, `Bath`, `Maximize2`, `MapPin`, `Phone`, `Mail`, `MessageSquare`, `Calendar`, `Sparkles`, `CheckCircle2`, `AlertTriangle`).
- **EmptyState (`components/feedback/EmptyState.tsx`):** Contextual empty placeholder with illustration and reset CTA.
- **ErrorBoundary (`components/feedback/ErrorBoundary.tsx`):** React error boundary capturing unexpected client runtime errors gracefully.
- `ConfirmationModal.tsx`: Destructive action warning (e.g., delete listing, archive property) with explicit Confirm / Cancel.