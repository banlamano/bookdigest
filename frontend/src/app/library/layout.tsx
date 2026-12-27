import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Book Summary Library',
  description: 'Browse all 900+ book summaries on BookDigest: business, self-help, psychology, fiction and more, searchable and sorted by category.',
  alternates: { canonical: 'https://book-digest.com/library' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
