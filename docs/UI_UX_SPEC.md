# UI/UX & Brand Design Specification (UI_UX_SPEC.md)
## Production-Ready Real Estate & Lead Management Platform

**Document Version:** 1.0.0  
**Brand Identity:** *ApnaProperty* (Luxury Architectural Precision & Prime Real Estate)  
**Design Philosophy:** Editorial Luxury, High Information Density, Zero Clutter, Fluid Motion  

---

### 1. Brand Direction & Visual Identity

- **Positioning:** High-trust, ultra-premium real estate agency catering to high-net-worth investors, luxury home seekers, and discerning tenants.
- **Visual Aesthetic:** Architectural minimalism inspired by contemporary bespoke residences. Combines deep obsidian and midnight slate foundations with warm brushed champagne-gold accents, subtle glassmorphism (frosted backdrop blur), and crisp modern typography.
- **Emotional Signature:** Authoritative, exclusive, transparent, and effortlessly smooth.

---

### 2. Typography System

The typographic hierarchy pairs a sharp, geometric editorial display font for headers with an ultra-legible, neutral sans-serif for numerical data, property specifications, and CRM tables:

| Role | Font Family | Weights | Usage |
| :--- | :--- | :--- | :--- |
| **Display & Headings** | **Plus Jakarta Sans** or **Outfit** | `600 (SemiBold)`, `700 (Bold)`, `800 (ExtraBold)` | Hero titles, property names, section headers, price tags. |
| **Body & UI Elements** | **Inter** | `400 (Regular)`, `500 (Medium)`, `600 (SemiBold)` | Body paragraphs, spec labels, form inputs, filter chips, table data. |
| **Monospace / Codes** | **JetBrains Mono** or `ui-monospace` | `500 (Medium)` | Property reference codes (`PK-10293`), lead reference IDs (`LD-84910`). |

#### Typographic Scales
- `Display Hero`: `text-5xl md:text-7xl` (`48px` to `72px`), `tracking-tight`, `leading-[1.1]`
- `H1 / Page Titles`: `text-3xl md:text-4xl` (`30px` to `36px`), `font-bold`, `tracking-tight`
- `H2 / Section Titles`: `text-2xl md:text-3xl` (`24px` to `30px`), `font-semibold`
- `H3 / Card Titles`: `text-lg md:text-xl` (`18px` to `20px`), `font-semibold`
- `Body / Descriptions`: `text-base` (`16px`), `leading-relaxed`, `text-slate-600 dark:text-slate-300`
- `Meta / Captions`: `text-xs md:text-sm` (`12px` to `14px`), `font-medium`, `text-slate-500`

---

### 3. Color Palette & Token System

```
+-----------------------------------------------------------------------------------------+
|                                    PALETTE TOKENS                                       |
|                                                                                         |
|  PRIMARY BRAND LUXURY:                                                                  |
|  [#0B0F17] Deep Obsidian (Dark Surface / Hero Background / Luxury Base)                 |
|  [#111827] Midnight Slate (Card Backgrounds in Dark Mode / Sidebar)                    |
|  [#1E293B] Deep Slate Border (Subtle divider and card border in Dark Mode)              |
|                                                                                         |
|  ACCENT CHAMPAGNE GOLD:                                                                 |
|  [#C5A059] Champagne Gold (Primary CTA, Badges, Active Tab Underline, 3D highlights)   |
|  [#DFBA73] Light Gold Hover (Interactive button hover state)                            |
|  [#947336] Muted Gold (Icons, subtle accents, borders on dark cards)                   |
|                                                                                         |
|  NEUTRAL LIGHT SURFACES:                                                                |
|  [#FAFAF9] Warm Alabaster (Light mode main background)                                  |
|  [#FFFFFF] Pure White (Card containers, modal surfaces, form inputs)                   |
|  [#F1F5F9] Cool Slate Tint (Secondary backgrounds, table alternating row tint)        |
|  [#E2E8F0] Light Border (Form field outlines, dividers)                                 |
|                                                                                         |
|  SEMANTIC STATUS TOKENS:                                                                |
|  [#10B981] Emerald Green: PUBLISHED, AVAILABLE, WON (Success & Active Badges)          |
|  [#F59E0B] Amber Warning: UNDER_OFFER, RESERVED, VIEWING_SCHEDULED                     |
|  [#6366F1] Indigo / Violet: DRAFT, QUALIFIED, IN_PERSON APPOINTMENT                    |
|  [#EF4444] Crimson Red: ARCHIVED, SOLD, LOST, FORM ERRORS                              |
+-----------------------------------------------------------------------------------------+
```

---

### 4. Layout, Spacing & Responsive Breakpoints

- **Grid System:** 12-column responsive grid on desktop with an 8pt base spacing rhythm (`p-2`, `p-4`, `p-6`, `p-8`, `p-12`, `p-16`).
- **Breakpoints:**
  - `sm`: `640px` (Small tablets & landscape phones)
  - `md`: `768px` (Tablets / Foldables)
  - `lg`: `1024px` (Laptops / Small desktops)
  - `xl`: `1280px` (Desktop monitors)
  - `2xl`: `1536px` (Wide screen displays)
- **Container Max-Widths:** Standard public container capped at `max-w-7xl` (`1280px`) with fluid horizontal padding (`px-4 sm:px-6 lg:px-8`). Admin interface utilizes `max-w-[1600px]` with collapsible sidebar.

---

### 5. Component Design Standards

#### 5.1 Navigation Bar (Public)
- Fixed sticky header with `backdrop-blur-md bg-white/80 dark:bg-slate-900/80` and subtle border bottom.
- Includes Brand Mark with gold emblem, Buy / Rent quick toggle, Location search pill, and "List Property" or "Contact Agent" CTA button.
- Mobile viewport displays a clean slide-over drawer with smooth spring physics.

#### 5.2 Property Cards (Grid & List Views)
- **Visual Anatomy:**
  - Aspect ratio 16:10 high-resolution media cover with hover zoom (`scale-105 transition-transform duration-500`).
  - Floating top badges: Purpose (`FOR SALE` / `FOR RENT`) on left, Status (`AVAILABLE` / `FEATURED` / `UNDER OFFER`) on right.
  - Price display in prominent bold typography (with localized abbreviations: e.g. "PKR 4.5 Crore" or "$1,250,000").
  - Title with single-line truncation.
  - Location pin icon with Area, City.
  - Icon row: Bedrooms, Bathrooms, Area Size with unit badge.
  - Bottom action bar: "View Details" primary link and instant "WhatsApp" / "Call" icon triggers.

#### 5.3 Interactive 3D Showcase Component
- High-performance canvas rendered via Three.js and React Three Fiber.
- OrbitControls with locked vertical polar angles to prevent disorienting camera flips.
- Controls Overlay: Camera viewpoint presets (Front, Aerial, Isometric, Entrance), Day/Night lighting toggle, Fullscreen toggle.
- Non-blocking asynchronous loader with ambient blur placeholder while the GLTF asset streams.

#### 5.4 Form Components & Validation States
- Form fields feature floating labels or clear persistent labels with explicit `id` and `htmlFor` connections.
- Real-time inline feedback:
  - Default: Border slate-300 with focus ring in warm gold (`focus:border-amber-600 focus:ring-1 focus:ring-amber-500`).
  - Error: Border crimson-500, error icon, and red text message beneath input.
  - Success: Subtle emerald checkmark indicator.

#### 5.5 Modals, Drawers & Lightboxes
- Accessible dialog primitives utilizing `aria-modal="true"`, `role="dialog"`, auto-focus trap, and keyboard ESC dismissal.
- Frosted dark backdrop (`bg-black/60 backdrop-blur-sm`).

---

### 6. Animation & Motion Design Principles (Motion for React)

- **Purposeful & Unobtrusive:** Animations exist solely to reinforce spatial context, hierarchy, and system feedback. No gratuitous spin or jarring bounce effects.
- **Micro-interactions:**
  - Card hover: Subtle elevation shadow rise (`shadow-md` $\rightarrow$ `shadow-2xl`) and 4px vertical translation (`-translate-y-1`).
  - Buttons: Gentle scale tap feedback (`whileTap={{ scale: 0.98 }}`).
  - Filter drawer / accordion: Smooth height animation (`transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] }`).
- **Accessibility & Reduced Motion:**
  - Always enforce `prefers-reduced-motion: reduce`. When detected, transitions collapse to instant or subtle opacity fades without positional translation.

---

### 7. Empty, Loading & Error States

- **Loading Skeletons:** Animated shimmering skeletons (`animate-pulse`) mirroring exact card and table structures to avoid layout shifts (CLS $< 0.05$).
- **Empty Search States:** High-aesthetic illustration/graphic with clear messaging: *"No properties matched your current filter criteria."* Includes quick action buttons: *"Reset Filters"* and *"View All Available Properties"*.
- **API Error Boundaries:** Error cards with clear retry buttons (`"Try Again"`) without exposing raw backend stack traces or database names.
