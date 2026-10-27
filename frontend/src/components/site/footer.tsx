import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { getSettings, socialLinks, telHref } from '@/lib/settings';
import { parseFaq } from '@/lib/faq';

export async function SiteFooter() {
  const s = await getSettings();
  const name = s.site_name || 'ApnaProperty';
  const socials = socialLinks(s);
  return (
    <footer className="bg-apex-obsidian text-white/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-apex-gold text-apex-obsidian"><Building2 className="h-4 w-4" aria-hidden /></span>
            {name === 'ApnaProperty' ? <>Apna<span className="text-apex-gold">Property</span></> : name}
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed">{s.footer_text || 'Premium homes, plots and commercial spaces across Pakistan, with a team that stays with you from first viewing to final handover.'}</p>
          {(s.contact_phone || s.contact_email || s.office_address) && (
            <address className="mt-5 space-y-1 text-sm not-italic">
              {s.office_address && <p className="whitespace-pre-line">{s.office_address}</p>}
              {s.contact_phone && <p><a className="hover:text-apex-gold" href={telHref(s.contact_phone)}>{s.contact_phone}</a></p>}
              {s.contact_email && <p><a className="hover:text-apex-gold" href={`mailto:${s.contact_email}`}>{s.contact_email}</a></p>}
            </address>
          )}
          {socials.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-4 text-sm" aria-label="Social media">
              {socials.map((l) => <li key={l.label}><a className="hover:text-apex-gold" href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a></li>)}
            </ul>
          )}
        </div>
        <nav aria-label="Explore">
          <h2 className="text-sm font-semibold text-white">Explore</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link className="hover:text-apex-gold" href="/properties?purpose=FOR_SALE">Properties for sale</Link></li>
            <li><Link className="hover:text-apex-gold" href="/properties?purpose=FOR_RENT">Properties for rent</Link></li>
            <li><Link className="hover:text-apex-gold" href="/developments">Developments</Link></li>
            <li><Link className="hover:text-apex-gold" href="/blog">Insights</Link></li>
            <li><Link className="hover:text-apex-gold" href="/about">About us</Link></li>
            <li><Link className="hover:text-apex-gold" href="/contact">Contact us</Link></li>
          </ul>
        </nav>
        <nav aria-label="Legal and staff">
          <h2 className="text-sm font-semibold text-white">Information</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {parseFaq(s.faq_content).length > 0 && <li><Link className="hover:text-apex-gold" href="/faq">FAQ</Link></li>}
            {s.privacy_content && <li><Link className="hover:text-apex-gold" href="/privacy">Privacy policy</Link></li>}
            {s.terms_content && <li><Link className="hover:text-apex-gold" href="/terms">Terms &amp; conditions</Link></li>}
            <li><Link className="hover:text-apex-gold" href="/admin/login">Staff sign in</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs">© {new Date().getFullYear()} {name}. All rights reserved.</div>
    </footer>
  );
}
