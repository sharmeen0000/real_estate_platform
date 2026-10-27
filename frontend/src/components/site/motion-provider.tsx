'use client';

import { LazyMotion } from 'framer-motion';

// Animation features are fetched after first paint instead of being part of the initial JS bundle
const loadFeatures = () => import('framer-motion').then((mod) => mod.domAnimation);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      {children}
    </LazyMotion>
  );
}
