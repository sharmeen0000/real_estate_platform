export interface PropertyCardData {
  id: string;
  referenceCode: string;
  slug: string;
  title: string;
  price: string;
  purpose: 'FOR_SALE' | 'FOR_RENT';
  publicationStatus: string;
  availabilityStatus: string;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSize: string;
  areaUnit: string;
  address: string;
  isFeatured: boolean;
  thumbnail: string | null;
  createdAt: string;
  location: { city: string; area: string; society: string | null; slug: string };
  category: { name: string; slug: string; parentType: string };
}

export interface PropertyDetail extends Omit<PropertyCardData, 'thumbnail' | 'location'> {
  location: PropertyCardData['location'] & { latitude: string | null; longitude: string | null };
  description: string;
  images: { id: string; originalUrl: string; mediumUrl: string | null; thumbnailUrl: string | null; isPrimary: boolean; caption: string | null }[];
  amenities: { id: string; name: string; slug: string; category: string }[];
  listingAgent: { id: string; fullName: string; phone: string | null; avatarUrl: string | null; email: string } | null;
  development: { id: string; name: string; developerName: string | null } | null;
}

export interface Lookups {
  locations: { id: string; city: string; area: string; society: string | null }[];
  categories: { id: string; name: string; slug: string; parentType: string }[];
  amenities: { id: string; name: string; category: string }[];
  developments: { id: string; name: string }[];
  agents: { id: string; fullName: string; role: string }[];
}

export interface AdminProperty {
  id: string;
  referenceCode: string;
  slug: string;
  title: string;
  description: string;
  price: string;
  purpose: 'FOR_SALE' | 'FOR_RENT';
  publicationStatus: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  availabilityStatus: string;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSize: string;
  areaUnit: string;
  address: string;
  isFeatured: boolean;
  locationId: string;
  categoryId: string;
  developmentId: string | null;
  amenityIds: string[];
  location: { city: string; area: string };
  category: { name: string };
  images: { id: string; originalUrl: string; mediumUrl: string | null; thumbnailUrl: string | null; isPrimary: boolean; caption: string | null; displayOrder: number }[];
  _count: { leads: number };
}

export interface LeadRow {
  id: string;
  referenceCode: string;
  fullName: string;
  email: string;
  phone: string;
  message: string;
  status: string;
  priority: string;
  source: string;
  lostReason: string | null;
  nextFollowUpDate: string | null;
  createdAt: string;
  property: { id: string; title: string; slug: string; referenceCode: string } | null;
  assignedAgent: { id: string; fullName: string } | null;
}

export interface LeadDetail extends LeadRow {
  activities: { id: string; activityType: string; notes: string; createdAt: string; agent: { fullName: string } | null }[];
  appointments: { id: string; referenceCode: string; status: string; scheduledDateTime: string }[];
}

export interface AppointmentRow {
  id: string;
  referenceCode: string;
  scheduledDateTime: string;
  appointmentType: string;
  status: string;
  visitorNotes: string | null;
  agentNotes: string | null;
  property: { id: string; title: string; slug: string } | null;
  lead: { id: string; fullName: string; phone: string; email: string } | null;
  agent: { id: string; fullName: string } | null;
}

export interface BlogCard {
  slug: string;
  title: string;
  excerpt: string | null;
  coverImage: string | null;
  category: string | null;
  publishedAt: string | null;
  author: { fullName: string } | null;
}

export interface BlogPostPublic extends BlogCard {
  content: string;
  metaTitle: string | null;
  metaDescription: string | null;
  updatedAt: string;
}

export interface AdminBlogPost extends BlogPostPublic {
  id: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  createdAt: string;
}

export interface DevelopmentCard {
  slug: string;
  name: string;
  developerName: string | null;
  description: string | null;
  bannerImage: string | null;
  propertyCount: number;
}

export interface DevelopmentDetail extends Omit<DevelopmentCard, 'propertyCount'> {
  properties: PropertyCardData[];
}
