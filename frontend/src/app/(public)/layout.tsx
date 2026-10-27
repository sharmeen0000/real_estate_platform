import { SiteHeader } from '@/components/site/header';
import { SiteFooter } from '@/components/site/footer';
import { MotionProvider } from '@/components/site/motion-provider';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-apex-gold focus:px-4 focus:py-2 focus:text-apex-obsidian">Skip to content</a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
    </MotionProvider>
  );
}
