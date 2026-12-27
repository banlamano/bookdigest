import { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import BookDetailClient from './BookDetailClient';
import { getBook, resolveParam } from '@/lib/book-server';

// Force dynamic rendering
export const dynamic = 'force-dynamic';
export const revalidate = 3600; // Revalidate every hour

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://bookdigest-lypx.onrender.com';

// Fetch same-category books server-side so the "Related books" cross-links are
// in the initial HTML (crawlable, spreads internal authority across the catalog).
async function getRelatedBooks(
  categoryId?: string,
  currentId?: string,
  language: string = 'en'
) {
  if (!categoryId) return [];
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const url = new URL(`${API_URL}/api/books`);
    url.searchParams.append('category', categoryId);
    url.searchParams.append('limit', '7'); // fetch 7, drop current, keep up to 6
    url.searchParams.append('language', language);

    const res = await fetch(url.toString(), {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) return [];

    const data = await res.json();
    const books = data?.data?.books ?? [];
    return (Array.isArray(books) ? books : [])
      .filter((b: any) => b?.id !== currentId && (b?.slug || b?.id))
      .slice(0, 6)
      .map((b: any) => ({
        id: b.id,
        slug: b.slug || b.id,
        title: b.title,
        author: b.author,
        coverImage: b.coverImage,
      }));
  } catch {
    return [];
  }
}

// Generate metadata for SEO
export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const { identifier } = resolveParam(params.id);
  const book = await getBook(identifier);

  if (!book) {
    return {
      title: 'Book Summary - BookDigest',
      description: 'Discover book summaries, key insights, and actionable takeaways.',
    };
  }

  const isDe = book.language === 'de';
  // Front-load the exact query users search for ("<book> summary"/"<book> zusammenfassung").
  // Google weights the start of the <title> most, so the primary keyword leads.
  const bookTitle = isDe
    ? `${book.title} Zusammenfassung — ${book.author} | Kernideen & Analyse`
    : `${book.title} Summary — ${book.author} | Key Insights & Analysis`;
  // Keyword-rich meta description that leads with intent and weaves in the synonym
  // cluster people actually search (plot / synopsis / themes / takeaways).
  const bookDescription = isDe
    ? `Kostenlose Zusammenfassung von ${book.title} von ${book.author}: Handlung, zentrale Themen, Charaktere und Kernaussagen — Synopsis und Analyse in 15 Minuten.`
    : `Free summary of ${book.title} by ${book.author}: plot overview, key themes, characters, and main takeaways — synopsis and analysis in a 15-minute read.`;

  const canonicalSlug = book.slug || params.id;

  return {
    title: bookTitle,
    description: bookDescription,
    keywords: [
      book.title,
      `${book.title} ${isDe ? 'zusammenfassung' : 'summary'}`,
      `${book.title} ${isDe ? 'inhaltsangabe' : 'synopsis'}`,
      `${book.title} ${isDe ? 'handlung' : 'plot summary'}`,
      `${book.title} ${isDe ? 'analyse' : 'analysis'}`,
      `${book.title} ${isDe ? 'themen' : 'themes'}`,
      book.author,
      `${book.author} books`,
      book.category?.name || '',
      `${book.category?.name || ''} books`,
      isDe ? 'buchzusammenfassung' : 'book summary',
      'book notes',
      'key insights',
      'book takeaways',
      '15 minute read',
    ].filter(Boolean),
    authors: [{ name: book.author }],
    openGraph: {
      title: bookTitle,
      description: bookDescription,
      type: 'article',
      images: book.coverImage
        ? [
          {
            url: book.coverImage,
            width: 400,
            height: 600,
            alt: `${book.title} book cover`,
          },
        ]
        : undefined,
      publishedTime: book.createdAt,
      modifiedTime: book.updatedAt,
      authors: [book.author],
      tags: [book.category?.name, 'Book Summary', 'Key Insights'].filter(Boolean),
    },
    twitter: {
      card: 'summary_large_image',
      title: bookTitle,
      description: bookDescription,
      images: book.coverImage ? [book.coverImage] : undefined,
    },
    alternates: {
      canonical: `https://book-digest.com/books/${canonicalSlug}`,
      // hreflang tags — tell search engines which language version to serve in each market.
      // Falls back gracefully when no alternate exists (only one language version on file).
      languages: book._alternateSlug
        ? {
            [book.language === 'de' ? 'en' : 'de']: `https://book-digest.com/books/${book._alternateSlug}`,
            [book.language]: `https://book-digest.com/books/${canonicalSlug}`,
            'x-default': `https://book-digest.com/books/${book.language === 'en' ? canonicalSlug : book._alternateSlug}`,
          }
        : undefined,
    },
  };
}

export default async function BookDetailPage({ params }: { params: { id: string } }) {
  const { identifier, isLegacy } = resolveParam(params.id);
  const book = await getBook(identifier);

  // If the URL used a legacy format (UUID or title-summary-uuid) and the book has a slug,
  // do a 301 permanent redirect to the clean slug URL for SEO
  if (isLegacy && book?.slug) {
    permanentRedirect(`/books/${book.slug}`);
  }

  if (!book) {
    notFound();
  }

  const breadcrumbItems = [
    { name: 'Home', url: 'https://book-digest.com' },
    { name: 'Library', url: 'https://book-digest.com/library' },
    { name: book?.title || 'Book Details', url: `https://book-digest.com/books/${book?.slug || params.id}` },
  ];

  // Related books in the book's own language, not the visitor's: a crawler has no
  // language cookie, so German pages used to link only to English books.
  const relatedBooks = await getRelatedBooks(book?.category?.id, book?.id, book?.language || 'en');

  return (
    <BookDetailClient
      bookId={book.id}
      initialBook={book}
      breadcrumbItems={breadcrumbItems}
      initialRelated={relatedBooks}
    />
  );
}
