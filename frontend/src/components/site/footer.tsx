import Link from 'next/link';
import { Building2 } from 'lucide-react';

export function SiteFooter() {
  return (
    <footer className="bg-apex-obsidian text-white/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-apex-gold text-apex-obsidian"><Building2 className="h-4 w-4" aria-hidden /></span>
            Apna<span className="text-apex-gold">Property</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed">Premium homes, plots and commercial spaces across Pakistan, with a team that stays with you from first viewing to final handover.</p>
        </div>
        <nav aria-label="Explore">
          <h2 className="text-sm font-semibold text-white">Explore</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link className="hover:text-apex-gold" href="/properties?purpose=FOR_SALE">Properties for sale</Link></li>
            <li><Link className="hover:text-apex-gold" href="/properties?purpose=FOR_RENT">Properties for rent</Link></li>
            <li><Link className="hover:text-apex-gold" href="/blog">Insights</Link></li>
            <li><Link className="hover:text-apex-gold" href="/contact">Contact us</Link></li>
          </ul>
        </nav>
        <nav aria-label="Staff">
          <h2 className="text-sm font-semibold text-white">Team</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link className="hover:text-apex-gold" href="/admin/login">Staff sign in</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs">© {new Date().getFullYear()} ApnaProperty. All rights reserved.</div>
    </footer>
  );
}
