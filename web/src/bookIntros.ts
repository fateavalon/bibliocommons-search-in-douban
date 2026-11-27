import type { Book } from "./types";

let loadPromise: Promise<Record<string, string>> | null = null;

function loadIntroMap(): Promise<Record<string, string>> {
  if (window.BOOK_INTROS) return Promise.resolve(window.BOOK_INTROS);
  if (loadPromise) return loadPromise;

  const request = new Promise<Record<string, string>>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${import.meta.env.BASE_URL}books_intro.js`;
    script.async = true;
    script.onload = () => {
      if (window.BOOK_INTROS) {
        resolve(window.BOOK_INTROS);
      } else {
        reject(new Error("Introduction data did not initialize"));
      }
    };
    script.onerror = () => reject(new Error("Failed to load introduction data"));
    document.head.appendChild(script);
  });
  const result = request.catch((error) => {
    loadPromise = null;
    throw error;
  });
  loadPromise = result;
  return result;
}

export async function loadBookIntro(book: Book): Promise<string> {
  if (!book.di) return "";
  const intros = await loadIntroMap();
  return intros[book.di] || "";
}
