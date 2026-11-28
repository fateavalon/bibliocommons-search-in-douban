export const READING_LIST_VERSION = 1 as const;
export const READING_LIST_STORAGE_KEY = "bay-area-chinese-books:reading-list:v1";

export interface ReadingListItem {
  isbn: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface ReadingListDocument {
  version: typeof READING_LIST_VERSION;
  updatedAt: string;
  items: Record<string, ReadingListItem>;
}

export interface ReadingListSnapshot {
  items: Record<string, ReadingListItem>;
  count: number;
  updatedAt: string;
  persistenceError: string;
}

export interface ReadingListImportResult {
  imported: number;
  ignored: number;
  activeCount: number;
}

export interface ReadingListStore {
  getSnapshot(): ReadingListSnapshot;
  subscribe(listener: () => void): () => void;
  isSaved(isbn?: string): boolean;
  toggle(isbn: string): void;
  remove(isbn: string): void;
  exportJSON(): string;
  importJSON(raw: string): ReadingListImportResult;
}

const EMPTY_DOCUMENT: ReadingListDocument = {
  version: READING_LIST_VERSION,
  updatedAt: "",
  items: {},
};

function normalizeIsbn(value: unknown): string {
  if (typeof value !== "string") return "";
  const isbn = value.toUpperCase().replace(/[^0-9X]/g, "");
  return isbn.length === 10 || isbn.length === 13 ? isbn : "";
}

function validTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function parseDocument(raw: string | null): ReadingListDocument {
  if (!raw) return { ...EMPTY_DOCUMENT, items: {} };
  const value = JSON.parse(raw) as Partial<ReadingListDocument>;
  if (value.version !== READING_LIST_VERSION || !value.items || typeof value.items !== "object") {
    throw new Error("不支持的书单文件版本");
  }

  const items: Record<string, ReadingListItem> = {};
  for (const [key, candidate] of Object.entries(value.items)) {
    if (!candidate || typeof candidate !== "object") continue;
    const item = candidate as Partial<ReadingListItem>;
    const isbn = normalizeIsbn(item.isbn || key);
    if (!isbn || !validTimestamp(item.createdAt) || !validTimestamp(item.updatedAt)) continue;
    items[isbn] = {
      isbn,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      ...(validTimestamp(item.deletedAt) ? { deletedAt: item.deletedAt } : {}),
    };
  }

  return {
    version: READING_LIST_VERSION,
    updatedAt: validTimestamp(value.updatedAt) ? value.updatedAt : "",
    items,
  };
}

function makeSnapshot(document: ReadingListDocument, persistenceError = ""): ReadingListSnapshot {
  return {
    items: document.items,
    count: Object.values(document.items).filter((item) => !item.deletedAt).length,
    updatedAt: document.updatedAt,
    persistenceError,
  };
}

export class LocalReadingListStore implements ReadingListStore {
  private document: ReadingListDocument;
  private snapshot: ReadingListSnapshot;
  private listeners = new Set<() => void>();

  constructor() {
    let persistenceError = "";
    try {
      this.document = typeof window === "undefined"
        ? { ...EMPTY_DOCUMENT, items: {} }
        : parseDocument(window.localStorage.getItem(READING_LIST_STORAGE_KEY));
    } catch {
      this.document = { ...EMPTY_DOCUMENT, items: {} };
      persistenceError = "浏览器中的书单数据无法读取；本次修改可能不会永久保存。";
    }
    this.snapshot = makeSnapshot(this.document, persistenceError);

    if (typeof window !== "undefined") {
      window.addEventListener("storage", (event) => {
        if (event.key !== READING_LIST_STORAGE_KEY) return;
        try {
          this.document = parseDocument(event.newValue);
          this.publish("");
        } catch {
          this.publish("另一个标签页写入了无法识别的书单数据。当前页面保留原有书单。");
        }
      });
    }
  }

  getSnapshot = (): ReadingListSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  isSaved = (isbn?: string): boolean => {
    const key = normalizeIsbn(isbn);
    return Boolean(key && this.document.items[key] && !this.document.items[key].deletedAt);
  };

  toggle = (isbn: string): void => {
    const key = normalizeIsbn(isbn);
    if (!key) return;
    if (this.isSaved(key)) this.remove(key);
    else this.save(key);
  };

  remove = (isbn: string): void => {
    const key = normalizeIsbn(isbn);
    const existing = this.document.items[key];
    if (!key || !existing || existing.deletedAt) return;
    const now = new Date().toISOString();
    this.commit({
      ...this.document.items,
      [key]: { ...existing, updatedAt: now, deletedAt: now },
    }, now);
  };

  exportJSON = (): string => JSON.stringify({
    ...this.document,
    exportedAt: new Date().toISOString(),
  }, null, 2);

  importJSON = (raw: string): ReadingListImportResult => {
    if (raw.length > 5_000_000) throw new Error("书单文件过大");
    const incoming = parseDocument(raw);
    const items = { ...this.document.items };
    let imported = 0;
    let ignored = 0;
    const now = new Date().toISOString();

    for (const [isbn, item] of Object.entries(incoming.items)) {
      const current = items[isbn];
      // Manual import is intentionally non-destructive: active entries can
      // restore a locally deleted bookmark, while imported tombstones never
      // delete a bookmark that is currently active.
      if (!item.deletedAt && (!current || current.deletedAt)) {
        items[isbn] = { isbn, createdAt: item.createdAt, updatedAt: now };
        imported++;
      } else if (item.deletedAt && !current) {
        items[isbn] = item;
        ignored++;
      } else {
        ignored++;
      }
    }

    if (imported > 0) this.commit(items, now);
    return { imported, ignored, activeCount: makeSnapshot(this.document).count };
  };

  private save(isbn: string): void {
    const now = new Date().toISOString();
    this.commit({
      ...this.document.items,
      [isbn]: { isbn, createdAt: now, updatedAt: now },
    }, now);
  }

  private commit(items: Record<string, ReadingListItem>, updatedAt: string): void {
    this.document = { version: READING_LIST_VERSION, updatedAt, items };
    let persistenceError = "";
    try {
      window.localStorage.setItem(READING_LIST_STORAGE_KEY, JSON.stringify(this.document));
    } catch {
      persistenceError = "无法写入浏览器本地存储；本次修改只在当前页面有效。";
    }
    this.publish(persistenceError);
  }

  private publish(persistenceError: string): void {
    this.snapshot = makeSnapshot(this.document, persistenceError);
    this.listeners.forEach((listener) => listener());
  }
}

export const readingListStore = new LocalReadingListStore();
