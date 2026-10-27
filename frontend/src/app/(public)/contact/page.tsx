import type { Metadata } from 'next';
import { Phone, MessageCircle, Mail, MapPin, Clock } from 'lucide-react';
import { LeadForm } from '@/components/site/lead-forms';
import { getSettings, telHref, whatsappHref } from '@/lib/settings';

export const metadata: Metadata = {
  title: 'Contact | ApnaProperty',
  description: 'Send an inquiry or request a callback from the ApnaProperty team.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const s = await getSettings();
  const hasDetails = s.contact_phone || s.whatsapp_number || s.contact_email || s.office_address || s.business_hours;
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-3xl font-bold md:text-4xl">Contact us</h1>
      <p className="mt-3 text-muted-foreground">Tell us what you need and an agent will get back to you.</p>
      <div className={`mt-8 grid grid-cols-1 gap-8 ${hasDetails ? 'lg:grid-cols-[1fr_340px]' : 'max-w-2xl'}`}>
        <div className="rounded-2xl border bg-card p-6 shadow-sm"><LeadForm mode="inquiry" /></div>
        {hasDetails && (
          <aside aria-label="Contact details" className="h-fit space-y-4 rounded-2xl border bg-card p-6 text-sm">
            <h2 className="font-display text-lg font-semibold">Reach us directly</h2>
            {s.contact_phone && <p className="flex items-start gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-apex-gold-dark" aria-hidden /><a className="hover:underline" href={telHref(s.contact_phone)}>{s.contact_phone}</a></p>}
            {s.whatsapp_number && <p className="flex items-start gap-3"><MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-apex-gold-dark" aria-hidden /><a className="hover:underline" href={whatsappHref(s.whatsapp_number)} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></p>}
            {s.contact_email && <p className="flex items-start gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-apex-gold-dark" aria-hidden /><a className="break-all hover:underline" href={`mailto:${s.contact_email}`}>{s.contact_email}</a></p>}
            {s.office_address && <p className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-apex-gold-dark" aria-hidden /><span className="whitespace-pre-line">{s.office_address}</span></p>}
            {s.business_hours && <p className="flex items-start gap-3"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-apex-gold-dark" aria-hidden /><span className="whitespace-pre-line">{s.business_hours}</span></p>}
          </aside>
        )}
      </div>
    </div>
  );
}
