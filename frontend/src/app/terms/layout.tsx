import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'The terms for using BookDigest, including accounts, subscriptions and billing.',
  alternates: { canonical: 'https://book-digest.com/terms' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
