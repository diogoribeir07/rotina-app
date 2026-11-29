/**
 * books-api.js — Pesquisa de livros 100% client-side (sem chaves secretas no frontend).
 * Cascata gratuita: Google Books (endpoint público) -> Open Library API.
 * Força sempre HTTPS nas capas para prevenir Mixed Content no iPhone.
 */

export function sanitizeCoverUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  return s.replace(/^http:\/\//i, "https://");
}

export function cleanIsbn(str) {
  const digits = String(str || "").replace(/[^0-9Xx]/g, "");
  return (digits.length === 10 || digits.length === 13) ? digits.toUpperCase() : "";
}

export function normalizeGoogleBookItem(item) {
  const info = item && item.volumeInfo ? item.volumeInfo : {};
  const identifiers = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
  const isbn13 = identifiers.find((x) => x.type === "ISBN_13")?.identifier;
  const isbn10 = identifiers.find((x) => x.type === "ISBN_10")?.identifier;
  const thumb = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || "";

  return {
    title: String(info.title || "").trim(),
    author: Array.isArray(info.authors) ? info.authors.join(", ") : "",
    isbn: isbn13 || isbn10 || "",
    total_pages: Number(info.pageCount) > 0 ? Number(info.pageCount) : 0,
    cover_url: sanitizeCoverUrl(thumb),
    source: "google_books"
  };
}

export function normalizeOpenLibraryDoc(doc) {
  const coverUrl = doc && doc.cover_i
    ? `https://covers.openlibrary.org/b/id/${encodeURIComponent(doc.cover_i)}-M.jpg`
    : "";
  const isbn = Array.isArray(doc?.isbn) && doc.isbn.length > 0 ? String(doc.isbn[0]) : "";
  return {
    title: String(doc?.title || "").trim(),
    author: Array.isArray(doc?.author_name) ? doc.author_name.slice(0, 2).join(", ") : "",
    isbn,
    total_pages: Number(doc?.number_of_pages_median) > 0 ? Number(doc.number_of_pages_median) : 0,
    cover_url: sanitizeCoverUrl(coverUrl),
    source: "open_library"
  };
}

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(id);
  }
}

export async function searchBooksOnline(rawQuery) {
  const query = String(rawQuery || "").trim();
  if (!query) return { results: [], source: "none" };

  const isbn = cleanIsbn(query);
  const gQuery = isbn ? `isbn:${isbn}` : query;
  const gUrl = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(gQuery)}&maxResults=6&printType=books`;

  let results = [];
  let source = "google_books";

  const gData = await fetchJsonWithTimeout(gUrl, 5500);
  if (gData && Array.isArray(gData.items) && gData.items.length > 0) {
    results = gData.items.map(normalizeGoogleBookItem).filter((b) => b.title);
  }

  // Fallback ou enriquecimento via Open Library se Google Books falhou/vazio ou veio sem capas
  const needsFallback = results.length === 0 || results.every((r) => !r.cover_url || !r.total_pages);
  if (needsFallback) {
    const olUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(isbn || query)}&fields=key,title,author_name,number_of_pages_median,cover_i,isbn&limit=6`;
    const olData = await fetchJsonWithTimeout(olUrl, 6000);
    if (olData && Array.isArray(olData.docs) && olData.docs.length > 0) {
      const olBooks = olData.docs.map(normalizeOpenLibraryDoc).filter((b) => b.title);
      if (results.length === 0) {
        results = olBooks;
        source = "open_library";
      } else {
        // Enriquece capas/páginas em falta
        results = results.map((gb) => {
          if (gb.cover_url && gb.total_pages) return gb;
          const match = olBooks.find((ol) =>
            (gb.isbn && ol.isbn === gb.isbn) ||
            ol.title.toLowerCase() === gb.title.toLowerCase()
          );
          if (!match) return gb;
          return Object.assign({}, gb, {
            cover_url: gb.cover_url || match.cover_url,
            total_pages: gb.total_pages || match.total_pages
          });
        });
        source = "hybrid";
      }
    }
  }

  return { results: results.slice(0, 6), source };
}
