'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, Map, Target, Zap, Shield, Globe } from 'lucide-react';

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen topo-bg">
      <div className="relative z-10">
        {/* Hero */}
        <section className="max-w-3xl mx-auto text-center pt-20 pb-16 px-6">
          <motion.div
            {...fadeUp}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/60 bg-card/50 backdrop-blur-sm mb-6"
          >
            <Compass className="w-3.5 h-3.5 text-copper" />
            <span className="text-xs font-mono tracking-wide text-muted-foreground uppercase">About</span>
          </motion.div>

          <motion.h1
            {...fadeUp}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="font-display text-4xl sm:text-5xl tracking-tight mb-6"
          >
            Built for the <span className="italic text-copper">co-op grind</span>
          </motion.h1>

          <motion.p
            {...fadeUp}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto"
          >
            Co-Op Compass is your personal application navigator. Track every deadline,
            organize your pipeline in a drag-and-drop Kanban board, and stop losing
            opportunities to spreadsheet chaos.
          </motion.p>
        </section>

        {/* Why */}
        <section className="max-w-3xl mx-auto px-6 pb-16">
          <motion.div
            {...fadeUp}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="rounded-xl border border-border/40 bg-card/40 backdrop-blur-sm p-8"
          >
            <h2 className="font-display text-2xl tracking-tight mb-4">Why we built this</h2>
            <p className="text-muted-foreground leading-relaxed">
              In a competitive co-op market, staying organized is the difference between landing
              a placement and missing out. Manual tracking leads to missed deadlines and lost
              opportunities. Co-Op Compass simplifies the entire workflow &mdash; from finding
              roles to tracking your progress through each stage.
            </p>
          </motion.div>
        </section>

        {/* Features */}
        <section className="max-w-3xl mx-auto px-6 pb-16">
          <motion.h2
            {...fadeUp}
            transition={{ duration: 0.5 }}
            className="font-display text-2xl tracking-tight mb-8"
          >
            What you get
          </motion.h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { icon: Map, title: 'Kanban Workflow', desc: 'Drag and drop applications through your pipeline stages.' },
              { icon: Target, title: 'Auto-Extract', desc: 'Paste a URL and we pull the job title, company, and logo.' },
              { icon: Zap, title: 'Edge-Fast', desc: 'Built on Cloudflare Workers for sub-50ms responses worldwide.' },
              { icon: Shield, title: 'Secure by Default', desc: 'Clerk auth with ownership validation on every request.' },
              { icon: Globe, title: 'Works Everywhere', desc: 'Responsive design that works on desktop, tablet, and mobile.' },
              { icon: Compass, title: 'Zero Config', desc: 'Sign up and start tracking. No setup, no onboarding walls.' },
            ].map(({ icon: Icon, title, desc }, i) => (
              <motion.div
                key={title}
                {...fadeUp}
                transition={{ duration: 0.4, delay: 0.05 * i }}
                className="group rounded-xl border border-border/40 bg-card/40 backdrop-blur-sm p-5 transition-all hover:border-copper/20 hover:bg-card/60"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-md bg-copper/8 mt-0.5">
                    <Icon className="w-4 h-4 text-copper" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm mb-1">{title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Tech Stack */}
        <section className="max-w-3xl mx-auto px-6 pb-16">
          <h2 className="font-display text-2xl tracking-tight mb-6">Built with</h2>
          <div className="flex flex-wrap gap-2">
            {[
              'Next.js 16',
              'React 19',
              'Tailwind CSS v4',
              'Cloudflare Workers',
              'Cloudflare KV',
              'Hono.js',
              'Clerk Auth',
              'Vercel',
            ].map(tech => (
              <span
                key={tech}
                className="px-3 py-1.5 rounded-md bg-card/50 border border-border/40 text-xs font-mono text-muted-foreground"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="max-w-3xl mx-auto text-center px-6 pb-24">
          <div className="rounded-xl border border-border/40 bg-card/40 backdrop-blur-sm p-10">
            <h2 className="font-display text-2xl tracking-tight mb-3">Ready to navigate?</h2>
            <p className="text-muted-foreground mb-6 text-sm">
              Start tracking your applications in under a minute.
            </p>
            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:shadow-lg hover:shadow-primary/20 hover:-translate-y-0.5 transition-all"
            >
              Open Dashboard
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
