import { Geist, Geist_Mono } from 'next/font/google';
import Script from 'next/script';
import { type ReactNode } from 'react';

import { AppSidebar } from '@/app/_components/app-sidebar';
import { SiteHeader } from '@/app/_components/site-header';
import { ThemeProvider } from '@/app/_components/theme-provider';
import { SITE_URL } from '@/app/_lib/site';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';

import type { Metadata } from 'next';

import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Cesco UI', template: '%s · Cesco UI' },
  description: 'Accessible shadcn components for Base UI, Radix and React Aria.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      suppressHydrationWarning
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {process.env.NODE_ENV === 'development' && process.env.PLAYWRIGHT_E2E !== '1' && (
          <Script
            src="https://unpkg.com/react-scan/dist/auto.global.js"
            crossOrigin="anonymous"
            strategy="beforeInteractive"
          />
        )}
      </head>
      <body className="min-h-dvh">
        <ThemeProvider>
          <SidebarProvider>
            <AppSidebar />
            <SidebarInset className="min-h-svh">
              <SiteHeader />
              <div className="min-w-0 flex-1 p-6 md:p-10">{children}</div>
            </SidebarInset>
          </SidebarProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
