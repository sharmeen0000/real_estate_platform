'use client';

import { use } from 'react';
import { PropertyForm } from '@/components/admin/property-form';

export default function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <PropertyForm propertyId={id} />;
}
