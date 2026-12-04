import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Noto_Sans_Telugu } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers';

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
  title: 'SakhiSetu Admin — Administrative Command Centre',
  description:
    'Independent administrative governance suite for State, District, Mandal, and Finance monitoring.',
  applicationName: 'SakhiSetu Admin',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${notoTelugu.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-canvas font-sans text-ink-primary antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
