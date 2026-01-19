import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import Nav from "./components/Nav";
import Providers from "./providers";
import { Toaster } from 'sonner';
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Co-Op Compass",
  description: "Your co-op job application tracker",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen`}>
          <Providers>
            <Nav />
            <Toaster richColors position="bottom-right" theme="system" />
            <div className="pt-16 min-h-[calc(100vh-4rem)]">
              {children}
            </div>
          </Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}