import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Manrope, Noto_Sans_Telugu } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
});

const notoTelugu = Noto_Sans_Telugu({
  subsets: ['telugu'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-telugu',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
});

export const metadata: Metadata = {
  title: 'IndiraMitra — SHG Digital Governance & Financial Management Platform',
  description:
    'Independent SHG digital governance, financial ledger, loan monitoring, and member mobile PWA prototype.',
  manifest: '/manifest.json',
  applicationName: 'IndiraMitra',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'IndiraMitra',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#075B46',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${inter.variable} ${notoTelugu.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen bg-canvas font-sans text-ink-primary antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
