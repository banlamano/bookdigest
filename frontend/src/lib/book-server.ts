import { cache } from 'react';

// API base URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://bookdigest-lypx.onrender.com';

// UUID regex for detecting legacy ID-based URLs
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Fetch book data on server (public data only for metadata).
//
// Returns null ONLY when the API says the book does not exist (404). Any other
// failure (429 rate limit, 5xx, timeout) throws, so the page answers 5xx and
// Google retries later. Returning null there used to render a 404, which tells
// Google the page is gone — every book page 404'd whenever the backend
// throttled.
//
// Wrapped in React cache(): the root layout (html lang), generateMetadata and
// the page all need the book, but one render makes only one API request.
export const getBook = cache(async (idOrSlug: string) => {
  let res: Response;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    const url = new URL(`${API_URL}/api/books/${idOrSlug}`);

    res = await fetch(url.toString(), {
      cache: 'no-store',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
  } catch (error) {
    console.error('Error fetching book:', error);
    throw new Error(`Book API unreachable for ${idOrSlug}`);
  }

  // If 401 (auth required), return a minimal book object for the client to handle
  if (res.status === 401) {
    return {
      id: idOrSlug,
      title: 'Book Summary',
      author: 'Unknown',
      requiresAuth: true,
      _alternateSlug: null,
    };
  }

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`Book API returned ${res.status} for ${idOrSlug}`);
  }

  const data = await res.json();
  const book = data?.data?.book;
  if (!book) return null;
  // Attach alternate-language slug for hreflang tags in metadata
  book._alternateSlug = data?.data?.alternateSlug || null;
  return book;
});

/**
 * Resolve the param to the real book identifier.
 * Old URLs like `atomic-habits-summary-<uuid>` embed the UUID after "-summary-" or "-zusammenfassung-".
 * New URLs are clean slugs like `atomic-habits-james-clear`.
 * Raw UUIDs are also supported for backwards compatibility.
 */
export function resolveParam(param: string): { identifier: string; isLegacy: boolean } {
  // Check for legacy format: <title>-summary-<uuid> or <title>-zusammenfassung-<uuid>
  const parts = param.split(/-summary-|-zusammenfassung-/);
  if (parts.length > 1) {
    const possibleId = parts[parts.length - 1];
    if (UUID_REGEX.test(possibleId)) {
      return { identifier: possibleId, isLegacy: true };
    }
  }

  // Check for raw UUID
  if (UUID_REGEX.test(param)) {
    return { identifier: param, isLegacy: true };
  }

  // It's a slug — pass it directly to the API (backend resolves slug → book)
  return { identifier: param, isLegacy: false };
}
