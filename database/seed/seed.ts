import path from 'path';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import {
  PrismaClient,
  Role,
  Purpose,
  PublicationStatus,
  AvailabilityStatus,
  AreaUnit,
  LeadStatus,
  LeadPriority,
  ActivityType,
  AppointmentStatus,
  AppointmentType,
} from '@prisma/client';

// ==============================================================================
// 1. Environment & Safety Verification
// ==============================================================================
// Explicitly resolve project root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Strict Production Guard
if (process.env.NODE_ENV === 'production') {
  console.error('⛔ FATAL: Database seeding is strictly forbidden in production environments!');
  process.exit(1);
}

// Strict Development Port 3307 & Database Isolation Guard
const dbUrl = process.env.DATABASE_URL || '';
const targetsPort3307 = dbUrl.includes(':3307/') || dbUrl.includes(':3307?');
const targetsRealestateDb = dbUrl.includes('/realestate_db');
const touchesPort3306 = dbUrl.includes(':3306');

if (!targetsPort3307 || !targetsRealestateDb || touchesPort3306) {
  console.error('⛔ FATAL: Database seeding is strictly restricted to local development database "realestate_db" on host port 3307.');
  console.error('⛔ Refusing execution: connection string does not match host port 3307 or touches port 3306.');
  process.exit(1);
}

const prisma = new PrismaClient({
  log: ['info', 'warn', 'error'],
});

async function main() {
  console.log('🌱 Starting ApnaProperty development database seed...');
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);

  // ============================================================================
  // 2. Site Settings (Platform Defaults)
  // ============================================================================
  console.log('⚙️  Seeding Site Settings...');
  const siteSettings = [
    {
      key: 'site_name',
      value: 'ApnaProperty',
      description: 'Public name of the real estate platform',
    },
    {
      key: 'contact_email',
      value: 'support@apnaproperty.com',
      description: 'Primary customer support and inquiry inbox',
    },
    {
      key: 'contact_phone',
      value: '+92-21-111-276-276',
      description: 'Main agency telephone hotline',
    },
    {
      key: 'currency',
      value: 'PKR',
      description: 'Default transaction and pricing currency',
    },
    {
      key: 'office_address',
      value: 'Executive Suite 14, Al-Tahir Commercial Tower, Blue Area, Islamabad',
      description: 'Primary corporate headquarters address',
    },
  ];

  for (const setting of siteSettings) {
    await prisma.siteSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  // ============================================================================
  // 3. Demo Users (Bcrypt Hashed Passwords)
  // ============================================================================
  console.log('👤 Seeding Demo Users...');
  // Standard development password for all demo accounts
  const devPasswordHash = await bcrypt.hash('DevPassword123!', 10);

  const demoUsers = [
    {
      email: 'superadmin@apnaproperty.com',
      fullName: 'Asad Khan (Super Admin)',
      role: Role.SUPER_ADMIN,
      phone: '+92-300-1112233',
      avatarUrl: '/uploads/avatars/asad-khan.webp',
      passwordHash: devPasswordHash,
      isActive: true,
    },
    {
      email: 'admin@apnaproperty.com',
      fullName: 'Fatima Tariq (Agency Director)',
      role: Role.ADMIN,
      phone: '+92-321-2223344',
      avatarUrl: '/uploads/avatars/fatima-tariq.webp',
      passwordHash: devPasswordHash,
      isActive: true,
    },
    {
      email: 'agent@apnaproperty.com',
      fullName: 'Zubair Ahmed (Senior Portfolio Agent)',
      role: Role.AGENT,
      phone: '+92-333-3334455',
      avatarUrl: '/uploads/avatars/zubair-ahmed.webp',
      passwordHash: devPasswordHash,
      isActive: true,
    },
  ];

  const createdUsers: Record<string, string> = {};
  for (const user of demoUsers) {
    const record = await prisma.user.upsert({
      where: { email: user.email },
      update: {
        // Idempotency safety: preserve user passwordHash, role, and active status if user already exists
        fullName: user.fullName,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
      },
      create: user,
    });
    createdUsers[user.email] = record.id;
  }

  // ============================================================================
  // 4. Locations (Karachi, Lahore, Islamabad)
  // ============================================================================
  console.log('🗺️  Seeding Locations...');
  const locations = [
    {
      city: 'Karachi',
      area: 'Clifton',
      society: 'Block 4',
      slug: 'karachi-clifton-block-4',
      latitude: 24.8236,
      longitude: 67.0317,
    },
    {
      city: 'Karachi',
      area: 'DHA',
      society: 'Phase 8',
      slug: 'karachi-dha-phase-8',
      latitude: 24.7892,
      longitude: 67.0673,
    },
    {
      city: 'Lahore',
      area: 'DHA',
      society: 'Phase 6',
      slug: 'lahore-dha-phase-6',
      latitude: 31.4725,
      longitude: 74.4361,
    },
    {
      city: 'Lahore',
      area: 'Gulberg',
      society: 'Gulberg III',
      slug: 'lahore-gulberg-3',
      latitude: 31.5097,
      longitude: 74.3524,
    },
    {
      city: 'Islamabad',
      area: 'Sector F',
      society: 'Sector F-7/2',
      slug: 'islamabad-f7-2',
      latitude: 33.7215,
      longitude: 73.0558,
    },
    {
      city: 'Islamabad',
      area: 'Sector E',
      society: 'Sector E-11/3',
      slug: 'islamabad-e11-3',
      latitude: 33.6989,
      longitude: 72.9781,
    },
  ];

  const createdLocations: Record<string, string> = {};
  for (const loc of locations) {
    const record = await prisma.location.upsert({
      where: { slug: loc.slug },
      update: loc,
      create: loc,
    });
    createdLocations[loc.slug] = record.id;
  }

  // ============================================================================
  // 5. Property Categories
  // ============================================================================
  console.log('🏢 Seeding Property Categories...');
  const categories = [
    {
      name: 'Houses & Luxury Villas',
      slug: 'houses-villas',
      parentType: 'RESIDENTIAL',
      icon: 'Home',
      description: 'Independent residential luxury homes, duplexes, and designer villas.',
    },
    {
      name: 'Flats & Luxury Apartments',
      slug: 'flats-apartments',
      parentType: 'RESIDENTIAL',
      icon: 'Building',
      description: 'Modern high-rise residential apartments, duplexes, and sea-view penthouses.',
    },
    {
      name: 'Residential & Commercial Plots',
      slug: 'plots',
      parentType: 'PLOT',
      icon: 'LandPlot',
      description: 'Prime residential and commercial development plots with clear title deeds.',
    },
    {
      name: 'Commercial Offices & Retail',
      slug: 'commercial',
      parentType: 'COMMERCIAL',
      icon: 'Briefcase',
      description: 'Grade-A corporate office suites, retail showrooms, and commercial plazas.',
    },
  ];

  const createdCategories: Record<string, string> = {};
  for (const cat of categories) {
    const record = await prisma.propertyCategory.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    createdCategories[cat.slug] = record.id;
  }

  // ============================================================================
  // 6. Amenities
  // ============================================================================
  console.log('✨ Seeding Amenities...');
  const amenities = [
    {
      name: 'Dedicated Covered Parking',
      slug: 'dedicated-parking',
      category: 'GENERAL',
      iconName: 'Car',
    },
    {
      name: '24/7 Gated Security & CCTV',
      slug: 'security-cctv',
      category: 'SECURITY',
      iconName: 'ShieldCheck',
    },
    {
      name: 'High-Speed Passenger Lift',
      slug: 'passenger-lift',
      category: 'GENERAL',
      iconName: 'ArrowUpDown',
    },
    {
      name: 'Infinity Swimming Pool',
      slug: 'swimming-pool',
      category: 'LEISURE',
      iconName: 'Waves',
    },
    {
      name: '100% Backup Power Generator',
      slug: 'backup-generator',
      category: 'GENERAL',
      iconName: 'Zap',
    },
    {
      name: 'Private Rooftop Garden',
      slug: 'rooftop-garden',
      category: 'LEISURE',
      iconName: 'Trees',
    },
  ];

  const createdAmenities: Record<string, string> = {};
  for (const amenity of amenities) {
    const record = await prisma.amenity.upsert({
      where: { slug: amenity.slug },
      update: amenity,
      create: amenity,
    });
    createdAmenities[amenity.slug] = record.id;
  }

  // ============================================================================
  // 7. Developments (Master Projects)
  // ============================================================================
  console.log('🏗️  Seeding Developments...');
  const developments = [
    {
      name: 'Emaar Oceanfront',
      slug: 'emaar-oceanfront-karachi',
      developerName: 'Emaar Pakistan',
      description: 'Gated master-planned waterfront community situated along the Arabian Sea coast in DHA Phase 8, Karachi.',
      bannerImage: '/uploads/developments/emaar-oceanfront.webp',
    },
    {
      name: 'DHA Raya Golf Resort',
      slug: 'dha-raya-golf-resort-lahore',
      developerName: 'DHA Lahore & BRDB Malaysia',
      description: 'Exclusive golf course resort community featuring fairway-facing residences, fairways, and a PGA championship clubhouse.',
      bannerImage: '/uploads/developments/dha-raya.webp',
    },
    {
      name: 'Eighteen Islamabad',
      slug: 'eighteen-islamabad',
      developerName: 'Ora Developers & Saif Group',
      description: 'Ultra-luxury lifestyle destination spread over 2.7 million square yards with an 18-hole championship golf course.',
      bannerImage: '/uploads/developments/eighteen-islamabad.webp',
    },
  ];

  const createdDevelopments: Record<string, string> = {};
  for (const dev of developments) {
    const record = await prisma.development.upsert({
      where: { slug: dev.slug },
      update: dev,
      create: dev,
    });
    createdDevelopments[dev.slug] = record.id;
  }

  // ============================================================================
  // 8. Properties
  // ============================================================================
  console.log('🏡 Seeding Properties...');
  const properties = [
    {
      referenceCode: 'PK-10101',
      slug: 'the-grand-clifton-penthouse',
      title: 'The Grand Clifton Penthouse with Panoramic Arabian Sea Views',
      description:
        'A magnificent 4,200 sq.ft duplex penthouse occupying the top two tiers of Ocean View Tower. Features floor-to-ceiling double-glazed curtain walls, Italian marble flooring, bespoke German kitchen cabinetry, smart climate control, private terrace plunge pool, and panoramic vistas of the Arabian Sea.',
      price: 145000000.0,
      purpose: Purpose.FOR_SALE,
      publicationStatus: PublicationStatus.PUBLISHED,
      availabilityStatus: AvailabilityStatus.AVAILABLE,
      bedrooms: 4,
      bathrooms: 5,
      areaSize: 4200.0,
      areaUnit: AreaUnit.SQFT,
      address: 'Duplex Penthouse 24A, Ocean View Tower, Clifton Block 4, Karachi',
      locationId: createdLocations['karachi-clifton-block-4'],
      categoryId: createdCategories['flats-apartments'],
      developmentId: createdDevelopments['emaar-oceanfront-karachi'],
      listingAgentId: createdUsers['agent@apnaproperty.com'],
      isFeatured: true,
      virtualTour3dUrl: '/models/properties/clifton-penthouse.glb',
      amenitySlugs: ['dedicated-parking', 'security-cctv', 'passenger-lift', 'swimming-pool', 'backup-generator'],
      images: [
        {
          originalUrl: '/uploads/properties/penthouse-hero.webp',
          mediumUrl: '/uploads/properties/penthouse-hero-med.webp',
          thumbnailUrl: '/uploads/properties/penthouse-hero-thumb.webp',
          displayOrder: 1,
          isPrimary: true,
          caption: 'Double-height living salon overlooking the Arabian Sea',
        },
        {
          originalUrl: '/uploads/properties/penthouse-terrace.webp',
          mediumUrl: '/uploads/properties/penthouse-terrace-med.webp',
          thumbnailUrl: '/uploads/properties/penthouse-terrace-thumb.webp',
          displayOrder: 2,
          isPrimary: false,
          caption: 'Private teak deck terrace and plunge pool',
        },
      ],
    },
    {
      referenceCode: 'PK-10102',
      slug: 'signature-fairway-villa-dha-phase-6',
      title: '1 Kanal Contemporary Fairway Designer Villa in DHA Phase 6',
      description:
        'Architect-designed 1 Kanal modern residence situated in Sector J, DHA Phase 6. Crafted with fair-face concrete, warm Spanish porcelain tiling, double-height entryway, basement entertainment cinema, solar net-metering array, and a landscaped rear lawn directly adjoining the golf green.',
      price: 185000000.0,
      purpose: Purpose.FOR_SALE,
      publicationStatus: PublicationStatus.PUBLISHED,
      availabilityStatus: AvailabilityStatus.AVAILABLE,
      bedrooms: 5,
      bathrooms: 6,
      areaSize: 1.0,
      areaUnit: AreaUnit.KANAL,
      address: 'Villa 14, Sector J, DHA Phase 6, Lahore',
      locationId: createdLocations['lahore-dha-phase-6'],
      categoryId: createdCategories['houses-villas'],
      developmentId: createdDevelopments['dha-raya-golf-resort-lahore'],
      listingAgentId: createdUsers['agent@apnaproperty.com'],
      isFeatured: true,
      virtualTour3dUrl: '/models/properties/dha-villa.glb',
      amenitySlugs: ['dedicated-parking', 'security-cctv', 'backup-generator', 'rooftop-garden'],
      images: [
        {
          originalUrl: '/uploads/properties/villa-facade.webp',
          mediumUrl: '/uploads/properties/villa-facade-med.webp',
          thumbnailUrl: '/uploads/properties/villa-facade-thumb.webp',
          displayOrder: 1,
          isPrimary: true,
          caption: 'Architectural front facade with timber louvers and night illumination',
        },
        {
          originalUrl: '/uploads/properties/villa-interior.webp',
          mediumUrl: '/uploads/properties/villa-interior-med.webp',
          thumbnailUrl: '/uploads/properties/villa-interior-thumb.webp',
          displayOrder: 2,
          isPrimary: false,
          caption: 'Open-concept formal dining and drawing area',
        },
      ],
    },
    {
      referenceCode: 'PK-10103',
      slug: 'executive-diplomatic-residence-f7',
      title: 'Bespoke 2 Kanal Architectural Mansion for Diplomatic Lease',
      description:
        'A high-security 2 Kanal compound in Sector F-7/2 Islamabad, designed specifically for diplomatic missions, ambassadors, or corporate executive leasing. Includes bullet-resistant perimeter glazing, independent guard quarters, industrial generator, commercial HVAC, and lush landscaped lawns.',
      price: 950000.0,
      purpose: Purpose.FOR_RENT,
      publicationStatus: PublicationStatus.PUBLISHED,
      availabilityStatus: AvailabilityStatus.AVAILABLE,
      bedrooms: 6,
      bathrooms: 7,
      areaSize: 2.0,
      areaUnit: AreaUnit.KANAL,
      address: 'Street 28, Sector F-7/2, Islamabad',
      locationId: createdLocations['islamabad-f7-2'],
      categoryId: createdCategories['houses-villas'],
      developmentId: null,
      listingAgentId: createdUsers['admin@apnaproperty.com'],
      isFeatured: true,
      virtualTour3dUrl: null,
      amenitySlugs: ['dedicated-parking', 'security-cctv', 'backup-generator', 'rooftop-garden', 'swimming-pool'],
      images: [
        {
          originalUrl: '/uploads/properties/f7-mansion-front.webp',
          mediumUrl: '/uploads/properties/f7-mansion-front-med.webp',
          thumbnailUrl: '/uploads/properties/f7-mansion-front-thumb.webp',
          displayOrder: 1,
          isPrimary: true,
          caption: 'Portico entrance and landscaped driveway',
        },
      ],
    },
    {
      referenceCode: 'PK-10104',
      slug: 'prime-commercial-corner-plot-gulberg',
      title: '8 Marla Corner Commercial Plot on Main Boulevard Gulberg III',
      description:
        'Prime commercial real estate plot situated at the junction of Gulberg III main thoroughfare. Approved by LDA for multi-story mixed-use retail and corporate office development. 100% clear litigation title with immediate possession.',
      price: 120000000.0,
      purpose: Purpose.FOR_SALE,
      publicationStatus: PublicationStatus.PUBLISHED,
      availabilityStatus: AvailabilityStatus.AVAILABLE,
      bedrooms: null,
      bathrooms: null,
      areaSize: 8.0,
      areaUnit: AreaUnit.MARLA,
      address: 'Plot 42-B, Commercial Zone, Gulberg III, Lahore',
      locationId: createdLocations['lahore-gulberg-3'],
      categoryId: createdCategories['plots'],
      developmentId: null,
      listingAgentId: createdUsers['agent@apnaproperty.com'],
      isFeatured: false,
      virtualTour3dUrl: null,
      amenitySlugs: ['security-cctv', 'dedicated-parking'],
      images: [
        {
          originalUrl: '/uploads/properties/gulberg-plot.webp',
          mediumUrl: '/uploads/properties/gulberg-plot-med.webp',
          thumbnailUrl: '/uploads/properties/gulberg-plot-thumb.webp',
          displayOrder: 1,
          isPrimary: true,
          caption: 'Demarcated corner boundary with dual road access',
        },
      ],
    },
  ];

  const createdProperties: Record<string, string> = {};

  for (const prop of properties) {
    const { amenitySlugs, images, ...propData } = prop;

    const record = await prisma.property.upsert({
      where: { referenceCode: propData.referenceCode },
      update: {},
      create: propData,
    });
    createdProperties[prop.referenceCode] = record.id;

    // Idempotent Image seeding using deterministic ID
    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      const imageId = `${record.id}-img-${img.displayOrder}`;
      await prisma.propertyImage.upsert({
        where: { id: imageId },
        update: {
          propertyId: record.id,
          originalUrl: img.originalUrl,
          mediumUrl: img.mediumUrl,
          thumbnailUrl: img.thumbnailUrl,
          displayOrder: img.displayOrder,
          isPrimary: img.isPrimary,
          caption: img.caption,
        },
        create: {
          id: imageId,
          propertyId: record.id,
          originalUrl: img.originalUrl,
          mediumUrl: img.mediumUrl,
          thumbnailUrl: img.thumbnailUrl,
          displayOrder: img.displayOrder,
          isPrimary: img.isPrimary,
          caption: img.caption,
        },
      });
    }

    // Idempotent Amenity Mappings using composite PK
    for (const aSlug of amenitySlugs) {
      const amenityId = createdAmenities[aSlug];
      if (amenityId) {
        await prisma.propertyAmenityMapping.upsert({
          where: {
            propertyId_amenityId: {
              propertyId: record.id,
              amenityId: amenityId,
            },
          },
          update: {},
          create: {
            propertyId: record.id,
            amenityId: amenityId,
          },
        });
      }
    }
  }

  // ============================================================================
  // 9. Sample Leads & CRM Pipeline
  // ============================================================================
  console.log('📋 Seeding Sample Inquiries & CRM Leads...');
  const sampleLeads = [
    {
      referenceCode: 'LD-90001',
      fullName: 'Hamza Alvi',
      email: 'hamza.alvi@example.com',
      phone: '+92-301-5551234',
      message: 'Interested in scheduling a private weekend viewing for the Clifton penthouse. Please confirm agent availability.',
      status: LeadStatus.VIEWING_SCHEDULED,
      priority: LeadPriority.HIGH,
      source: 'WEBSITE_INQUIRY',
      propertyId: createdProperties['PK-10101'],
      assignedAgentId: createdUsers['agent@apnaproperty.com'],
      nextFollowUpDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days later
    },
    {
      referenceCode: 'LD-90002',
      fullName: 'Dr. Ayesha Malik',
      email: 'ayesha.malik@example.com',
      phone: '+92-322-8889900',
      message: 'Looking for a 1 Kanal house in DHA Phase 6 Lahore for immediate purchase. Please send floor plans and video walkthrough.',
      status: LeadStatus.NEW,
      priority: LeadPriority.MEDIUM,
      source: 'PROPERTY_DETAIL_FORM',
      propertyId: createdProperties['PK-10102'],
      assignedAgentId: createdUsers['agent@apnaproperty.com'],
      nextFollowUpDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // tomorrow
    },
  ];

  for (const lead of sampleLeads) {
    const leadRecord = await prisma.lead.upsert({
      where: { referenceCode: lead.referenceCode },
      update: {},
      create: lead,
    });

    // Seed lead activity history (idempotent with deterministic ID)
    const act1Id = `act-${leadRecord.id}-1`;
    await prisma.leadActivity.upsert({
      where: { id: act1Id },
      update: {},
      create: {
        id: act1Id,
        leadId: leadRecord.id,
        agentId: lead.assignedAgentId,
        activityType: ActivityType.INQUIRY_CREATED,
        notes: `Initial lead registered via ${lead.source} for reference ${lead.referenceCode}.`,
      },
    });

    if (lead.status === LeadStatus.VIEWING_SCHEDULED) {
      const act2Id = `act-${leadRecord.id}-2`;
      await prisma.leadActivity.upsert({
        where: { id: act2Id },
        update: {},
        create: {
          id: act2Id,
          leadId: leadRecord.id,
          agentId: lead.assignedAgentId,
          activityType: ActivityType.CALL,
          notes: 'Phone call completed. Client verified pre-qualified budget and confirmed Saturday private walkthrough appointment.',
        },
      });

      // Seed appointment
      const apptRef = `AP-${lead.referenceCode.replace('LD-', '')}`;
      await prisma.appointment.upsert({
        where: { referenceCode: apptRef },
        update: {},
        create: {
          referenceCode: apptRef,
          leadId: leadRecord.id,
          propertyId: lead.propertyId,
          agentId: lead.assignedAgentId,
          scheduledDateTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
          appointmentType: AppointmentType.IN_PERSON,
          status: AppointmentStatus.CONFIRMED,
          visitorNotes: 'Client will arrive with spouse. Security gate pass required at tower lobby.',
          agentNotes: 'Bring luxury brochure, floor plan specification sheets, and maintenance cost breakdown.',
        },
      });
    }
  }

  console.log('✅ ApnaProperty development seed script prepared successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
