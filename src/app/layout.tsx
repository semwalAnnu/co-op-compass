import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Providers } from "@/components/providers";
import { clerkAppearance } from "@/components/brand/clerk-appearance";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Co-op Compass — Track every co-op application in one place",
    template: "%s · Co-op Compass",
  },
  description:
    "A fast, keyboard-friendly board for co-op and internship applications. Paste a posting link, track deadlines, and see where your search stands.",
  applicationName: "Co-op Compass",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbfc" },
    { media: "(prefers-color-scheme: dark)", color: "#16171a" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <ClerkProvider appearance={clerkAppearance} signInUrl="/sign-in" signUpUrl="/sign-up">
      <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
        <body className="min-h-dvh">
          <Providers>{children}</Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}
