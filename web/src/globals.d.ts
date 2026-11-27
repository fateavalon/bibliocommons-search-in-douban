import type { Book } from "./types";

declare global {
  interface Window {
    BOOKS: Book[];
    BOOK_INTROS?: Record<string, string>;
    IMG_PROXY_BASE?: string;
  }
  var BOOKS: Book[];
  var BOOK_INTROS: Record<string, string> | undefined;
}
