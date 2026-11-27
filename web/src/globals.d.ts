import type { Book, BooksMeta } from "./types";

declare global {
  interface Window {
    BOOKS: Book[];
    BOOK_INTROS?: Record<string, string>;
    BOOKS_META?: BooksMeta;
    IMG_PROXY_BASE?: string;
  }
  var BOOKS: Book[];
  var BOOK_INTROS: Record<string, string> | undefined;
  var BOOKS_META: BooksMeta | undefined;
}
