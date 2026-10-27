'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Building2, LayoutDashboard, Home, Users, CalendarDays, LogOut, Menu, X, Bell, Loader2, Database, UserCog, Newspaper, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

const NAV: { href: string; label: string; icon: typeof Home; exact?: boolean; adminOnly?: boolean }[] = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/properties', label: 'Properties', icon: Home },
  { href: '/admin/leads', label: 'Leads', icon: Users },
  { href: '/admin/appointments', label: 'Appointments', icon: CalendarDays },
  { href: '/admin/blog', label: 'Blog', icon: Newspaper, adminOnly: true },
  { href: '/admin/settings', label: 'Site settings', icon: SlidersHorizontal, adminOnly: true },
  { href: '/admin/master-data', label: 'Master data', icon: Database, adminOnly: true },
  { href: '/admin/staff', label: 'Staff', icon: UserCog, adminOnly: true },
];

interface Notifications { items: { id: string; title: string; message: string; actionUrl: string | null; isRead: boolean; createdAt: string }[]; unread: number }

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [bell, setBell] = useState(false);
  const [notes, setNotes] = useState<Notifications | null>(null);

  // Route protection: unauthenticated visitors are sent to the login page
  useEffect(() => {
    if (!loading && !user) router.replace('/admin/login');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api.get<Notifications>('/admin/notifications', undefined, true).then((r) => setNotes(r.data)).catch(() => undefined);
  }, [user, pathname]);

  if (loading || !user) {
    return <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading"><Loader2 className="h-6 w-6 animate-spin text-apex-gold" /></div>;
  }

  const signOut = async () => {
    await logout();
    router.replace('/admin/login');
  };
  const openBell = async () => {
    setBell((b) => !b);
    if (!bell && notes?.unread) {
      await api.post('/admin/notifications/read', undefined, true).catch(() => undefined);
      setNotes({ ...notes, unread: 0 });
    }
  };

  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <Link href="/admin" className="flex items-center gap-2 px-5 py-5 font-display text-lg font-bold text-white">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-apex-gold text-apex-obsidian"><Building2 className="h-4 w-4" aria-hidden /></span>Apna<span className="text-apex-gold">Property</span>
      </Link>
      <ul className="flex-1 space-y-1 px-3">
        {NAV.filter((n) => !n.adminOnly || isAdmin).map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} onClick={() => setMenu(false)} aria-current={active ? 'page' : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${active ? 'bg-apex-gold/15 text-apex-gold' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
                <Icon className="h-4 w-4" aria-hidden />{label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-white/10 p-4 text-sm text-white/70">
        <p className="truncate font-medium text-white">{user.fullName}</p>
        <p className="text-xs">{user.role.replace('_', ' ')}</p>
        <button type="button" onClick={signOut} className="mt-3 flex items-center gap-2 text-white/80 hover:text-apex-gold"><LogOut className="h-4 w-4" aria-hidden />Sign out</button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-secondary/40">
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-apex-obsidian lg:block">{sidebar}</aside>
      {menu && <div className="fixed inset-0 z-40 lg:hidden"><button aria-label="Close menu" className="absolute inset-0 bg-black/60" onClick={() => setMenu(false)} /><aside className="relative h-full w-64 bg-apex-obsidian">{sidebar}</aside></div>}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur">
          <button type="button" className="rounded-md p-2 lg:hidden" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>{menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          <span className="hidden text-sm text-muted-foreground lg:block">Signed in as {user.email}</span>
          <div className="relative">
            <button type="button" onClick={openBell} aria-label={`Notifications${notes?.unread ? `, ${notes.unread} unread` : ''}`} aria-expanded={bell} className="relative rounded-md p-2 hover:bg-accent">
              <Bell className="h-5 w-5" />
              {!!notes?.unread && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">{notes.unread}</span>}
            </button>
            {bell && (
              <div role="region" aria-label="Notifications" className="absolute right-0 mt-2 max-h-96 w-80 overflow-y-auto rounded-xl border bg-card p-2 shadow-xl">
                {notes?.items.length ? notes.items.map((n) => (
                  <Link key={n.id} href={n.actionUrl || '/admin'} onClick={() => setBell(false)} className="block rounded-lg p-3 text-sm hover:bg-accent">
                    <p className="font-medium">{n.title}</p><p className="text-xs text-muted-foreground">{n.message}</p>
                  </Link>
                )) : <p className="p-4 text-center text-sm text-muted-foreground">No notifications yet</p>}
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
