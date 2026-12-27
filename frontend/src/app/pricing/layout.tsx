import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'BookDigest plans compared: a free plan, Premium at €9.99 a month or €79.99 a year, and what each plan includes.',
  alternates: { canonical: 'https://book-digest.com/pricing' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
