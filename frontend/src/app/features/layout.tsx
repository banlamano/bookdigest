import type { Metadata } from 'next';

export const metadata: Metadata = {
  alternates: { canonical: 'https://book-digest.com/features' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
