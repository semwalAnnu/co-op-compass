import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { DM_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import Nav from "./components/Nav";
import Providers from "./providers";
import { Toaster } from 'sonner';
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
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
        <body className={`${dmSans.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} antialiased bg-background text-foreground min-h-screen grain`}>
          <Providers>
            <Nav />
            <Toaster
              richColors
              position="bottom-right"
              theme="system"
              toastOptions={{
                style: {
                  fontFamily: 'var(--font-dm-sans)',
                },
              }}
            />
            <div className="pt-16 min-h-[calc(100vh-4rem)]">
              {children}
            </div>
          </Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}
