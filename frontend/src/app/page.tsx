import { Building2, ShieldCheck, Layers, Database, Sparkles, ArrowUpRight, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 md:p-24 bg-gradient-to-b from-background via-background to-secondary/30">
      <div className="z-10 max-w-5xl w-full flex flex-col items-center text-center space-y-8">
        {/* Brand Emblem & Status Pill */}
        <div className="flex items-center gap-3">
          <Badge variant="gold" className="px-3 py-1 text-xs gap-1.5 uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-apex-gold" />
            Phase 02 Foundation Operational
          </Badge>
          <Badge variant="available" className="px-3 py-1 text-xs gap-1.5">
            <Activity className="h-3.5 w-3.5 animate-pulse" />
            Monorepo Active
          </Badge>
        </div>

        {/* Hero Title */}
        <div className="space-y-4 max-w-3xl">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-apex-gold/10 text-apex-gold mb-2 border border-apex-gold/20">
            <Building2 className="h-10 w-10 text-apex-gold" />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold font-display tracking-tight text-foreground">
            ApnaProperty Platform
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
            Production-ready real estate inventory and lead management platform engineered with Next.js 15,
            Express.js, TypeScript, MySQL 8, and Prisma ORM.
          </p>
        </div>

        {/* Core Architecture Foundations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full text-left pt-6">
          <Card className="border-border/80 hover:border-apex-gold/40 transition-colors">
            <CardHeader className="space-y-2">
              <div className="p-2 w-fit rounded-lg bg-primary/10 text-primary">
                <Layers className="h-5 w-5" />
              </div>
              <CardTitle className="text-lg">Next.js 15 Frontend</CardTitle>
              <CardDescription>
                App Router, React Server Components, Tailwind CSS, and shadcn/ui primitives.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-xs font-mono text-muted-foreground bg-muted p-2.5 rounded-md">
                Port 3000 • SSR + Client Islands
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/80 hover:border-apex-gold/40 transition-colors">
            <CardHeader className="space-y-2">
              <div className="p-2 w-fit rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <CardTitle className="text-lg">Express API Gateway</CardTitle>
              <CardDescription>
                TypeScript REST API with Helmet, CORS, centralized error handling, and Zod validation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-xs font-mono text-muted-foreground bg-muted p-2.5 rounded-md">
                Port 5000 • /api/v1/health
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/80 hover:border-apex-gold/40 transition-colors">
            <CardHeader className="space-y-2">
              <div className="p-2 w-fit rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Database className="h-5 w-5" />
              </div>
              <CardTitle className="text-lg">MySQL 8 & Prisma</CardTitle>
              <CardDescription>
                Docker Compose persistence with ACID relational schema matching DATABASE.md.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-xs font-mono text-muted-foreground bg-muted p-2.5 rounded-md">
                Port 3306 • Volume: mysql_data
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Button asChild variant="gold" size="lg" className="gap-2">
            <a href="http://localhost:5000/api/v1/health" target="_blank" rel="noopener noreferrer">
              Verify API Health Endpoint
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </Button>
          <Button asChild variant="outline" size="lg">
            <a href="#foundations">Review Architecture Standards</a>
          </Button>
        </div>
      </div>
    </main>
  );
}
