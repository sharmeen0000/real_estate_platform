'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { Building2, Menu, X, Phone } from 'lucide-react';

const NAV = [
  { href: '/properties?purpose=FOR_SALE', label: 'Buy' },
  { href: '/properties?purpose=FOR_RENT', label: 'Rent' },
  { href: '/properties', label: 'All Properties' },
  { href: '/developments', label: 'Developments' },
  { href: '/blog', label: 'Insights' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-apex-obsidian/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold text-white" aria-label="ApnaProperty home">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-apex-gold text-apex-obsidian"><Building2 className="h-4 w-4" aria-hidden /></span>
          Apna<span className="text-apex-gold">Property</span>
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-6 xl:gap-8 lg:flex">
          {NAV.map((n) => (
            <Link key={n.label} href={n.href} className="text-sm font-medium text-white/75 transition-colors hover:text-apex-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold">
              {n.label}
            </Link>
          ))}
          <Link href="/contact" className="inline-flex h-9 items-center gap-2 rounded-md bg-apex-gold px-4 text-sm font-semibold text-apex-obsidian transition-colors hover:bg-apex-gold-light">
            <Phone className="h-3.5 w-3.5" aria-hidden /> Request a Callback
          </Link>
        </nav>
        <button type="button" className="rounded-md p-2 text-white lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apex-gold" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <m.nav id="mobile-nav" aria-label="Mobile" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden border-t border-white/10 lg:hidden">
            <div className="flex flex-col px-4 py-3">
              {NAV.map((n) => (
                <Link key={n.label} href={n.href} onClick={() => setOpen(false)} className="rounded-md px-2 py-3 text-base font-medium text-white/85 hover:bg-white/5 hover:text-apex-gold">
                  {n.label}
                </Link>
              ))}
            </div>
          </m.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
