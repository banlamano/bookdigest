import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How BookDigest collects, uses and protects your personal data, and which rights you have.',
  alternates: { canonical: 'https://book-digest.com/privacy' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
