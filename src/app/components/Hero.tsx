'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, MapPin, BarChart3, Compass } from 'lucide-react';

export default function Hero() {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center overflow-hidden topo-bg topo-lines">
      {/* Floating decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-[15%] left-[10%] w-64 h-64 rounded-full"
          style={{
            background: 'radial-gradient(circle, var(--copper) 0%, transparent 70%)',
            opacity: 0.04,
          }}
          animate={{ y: [0, -20, 0], scale: [1, 1.05, 1] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute bottom-[20%] right-[15%] w-80 h-80 rounded-full"
          style={{
            background: 'radial-gradient(circle, var(--sage) 0%, transparent 70%)',
            opacity: 0.04,
          }}
          animate={{ y: [0, 15, 0], scale: [1, 1.03, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        />
      </div>

      <div className="relative z-10 text-center max-w-3xl mx-auto px-6">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/60 bg-card/50 backdrop-blur-sm mb-8"
        >
          <Compass className="w-3.5 h-3.5 text-copper" />
          <span className="text-xs font-mono tracking-wide text-muted-foreground uppercase">
            Navigate your career
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="font-display text-5xl sm:text-6xl md:text-7xl leading-[1.05] tracking-tight mb-6"
        >
          Chart your path{' '}
          <br className="hidden sm:block" />
          <span className="italic text-copper">to the right role</span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg sm:text-xl text-muted-foreground max-w-xl mx-auto mb-10 leading-relaxed"
        >
          A Kanban board built for co-op hunters. Track applications,
          stay organized, and never lose sight of a deadline.
        </motion.p>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Link
            href="/dashboard"
            className="group inline-flex items-center gap-2.5 px-7 py-3.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold tracking-wide transition-all hover:shadow-lg hover:shadow-primary/20 hover:-translate-y-0.5 active:translate-y-0"
          >
            Start Tracking
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/about"
            className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg border border-border/60 hover:border-border hover:bg-card/50 transition-all"
          >
            Learn More
          </Link>
        </motion.div>

        {/* Feature pills */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-wrap items-center justify-center gap-3 mt-16"
        >
          {[
            { icon: MapPin, label: 'Drag & drop workflow' },
            { icon: BarChart3, label: 'Application insights' },
            { icon: Compass, label: 'Auto-extract job details' },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-card/40 backdrop-blur-sm border border-border/40 text-xs text-muted-foreground"
            >
              <Icon className="w-3.5 h-3.5 text-copper/70" />
              {label}
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
