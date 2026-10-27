import type { Metadata } from 'next';
import { LeadForm } from '@/components/site/lead-forms';

export const metadata: Metadata = {
  title: 'Contact | ApnaProperty',
  description: 'Send an inquiry or request a callback from the ApnaProperty team.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-3xl font-bold md:text-4xl">Contact us</h1>
      <p className="mt-3 text-muted-foreground">Tell us what you need and an agent will get back to you.</p>
      <div className="mt-8 rounded-2xl border bg-card p-6 shadow-sm"><LeadForm mode="inquiry" /></div>
    </div>
  );
}
