'use client';

import Link from 'next/link';
import { useState } from 'react';
import { UserButton, SignedIn, SignedOut, SignInButton, SignUpButton } from '@clerk/nextjs';
import { Menu, X } from 'lucide-react';
import { ModeToggle } from '@/components/ModeToggle';
import { Button } from '@/components/ui/button';

export default function Nav() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="fixed top-0 w-full z-50 border-b border-border/30 bg-background/70 backdrop-blur-2xl">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-10">
            <Link
              href="/"
              className="flex items-center gap-2.5 group"
            >
              <div className="compass-mark transition-transform duration-300 group-hover:rotate-12" />
              <span className="font-display text-lg tracking-tight">
                Co-Op Compass
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              <Link
                href="/dashboard"
                className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-secondary/50"
              >
                Dashboard
              </Link>
              <Link
                href="/about"
                className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-secondary/50"
              >
                About
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2">
              <ModeToggle />
              <SignedIn>
                <UserButton afterSignOutUrl="/" />
              </SignedIn>
              <SignedOut>
                <SignInButton mode="modal">
                  <Button variant="ghost" size="sm" className="text-sm">
                    Sign In
                  </Button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <Button size="sm" className="text-sm bg-primary text-primary-foreground hover:bg-primary/90">
                    Sign Up
                  </Button>
                </SignUpButton>
              </SignedOut>
            </div>

            <div className="md:hidden flex items-center gap-2">
              <ModeToggle />
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Toggle menu"
              >
                {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="md:hidden border-t border-border/30 bg-background/95 backdrop-blur-2xl animate-slide-down">
          <div className="space-y-1 px-4 pb-4 pt-3">
            <Link
              href="/dashboard"
              className="block py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md px-3 hover:bg-secondary/50 transition-colors"
              onClick={() => setIsOpen(false)}
            >
              Dashboard
            </Link>
            <Link
              href="/about"
              className="block py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md px-3 hover:bg-secondary/50 transition-colors"
              onClick={() => setIsOpen(false)}
            >
              About
            </Link>
            <div className="px-3 py-3 flex flex-col gap-2 border-t border-border/30 mt-2 pt-3">
              <SignedIn>
                <div className="flex items-center gap-2.5">
                  <UserButton afterSignOutUrl="/" />
                  <span className="text-sm text-muted-foreground">Account</span>
                </div>
              </SignedIn>
              <SignedOut>
                <SignInButton mode="modal">
                  <Button variant="outline" className="w-full justify-start text-sm">Sign In</Button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <Button className="w-full justify-start text-sm">Sign Up</Button>
                </SignUpButton>
              </SignedOut>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
