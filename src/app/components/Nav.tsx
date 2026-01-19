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
    <nav className="fixed top-0 w-full z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1600px]">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Link 
              href="/" 
              className="text-lg font-bold tracking-tight flex items-center gap-2"
            >
              <div className="h-6 w-6 rounded-md bg-primary"></div>
              <span>Co-Op Compass</span>
            </Link>
            
            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-6">
              <Link 
                href="/dashboard" 
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Dashboard
              </Link>
              <Link 
                href="/about"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                About
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-4">
             {/* Desktop User Button */}
            <div className="hidden md:flex items-center gap-2">
              <ModeToggle />
              <SignedIn>
                <UserButton afterSignOutUrl="/" />
              </SignedIn>
              <SignedOut>
                <SignInButton mode="modal">
                  <Button variant="ghost" size="sm">Sign In</Button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <Button size="sm">Sign Up</Button>
                </SignUpButton>
              </SignedOut>
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center gap-2">
              <ModeToggle />
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 -mr-2 text-muted-foreground hover:text-foreground"
                aria-label="Toggle menu"
              >
                {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden border-t border-border">
          <div className="space-y-1 px-4 pb-3 pt-2">
            <Link 
              href="/dashboard"
              className="block py-2 text-base font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md px-3"
              onClick={() => setIsOpen(false)}
            >
              Dashboard
            </Link>
            <Link 
              href="/about"
              className="block py-2 text-base font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md px-3"
              onClick={() => setIsOpen(false)}
            >
              About
            </Link>
            <div className="px-3 py-2 flex flex-col gap-2">
              <SignedIn>
                <div className="flex items-center gap-2">
                  <UserButton afterSignOutUrl="/" />
                  <span className="text-sm font-medium">Account</span>
                </div>
              </SignedIn>
              <SignedOut>
                <SignInButton mode="modal">
                  <Button variant="outline" className="w-full justify-start">Sign In</Button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <Button className="w-full justify-start">Sign Up</Button>
                </SignUpButton>
              </SignedOut>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
