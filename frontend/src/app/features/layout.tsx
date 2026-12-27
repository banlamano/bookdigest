import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Features',
  description: 'What BookDigest offers: 15-minute book summaries with key insights, audio versions, progress tracking, mobile reading, in English and German.',
  alternates: { canonical: 'https://book-digest.com/features' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
