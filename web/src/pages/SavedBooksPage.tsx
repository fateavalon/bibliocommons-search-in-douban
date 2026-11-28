import { useCallback, useMemo, useRef, useState } from "react";
import type { Book } from "../types";
import { getAllBooks } from "../hooks/useBooks";
import { useReadingList } from "../hooks/useReadingList";
import { BookCard } from "../components/BookCard";
import { BookModal } from "../components/BookModal";
import styles from "./SavedBooksPage.module.css";

function formatDate(value: string): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function SavedBooksPage() {
  const { items, count, updatedAt, persistenceError, exportJSON, importJSON } = useReadingList();
  const [modalBook, setModalBook] = useState<Book | null>(null);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const { savedBooks, missingCount, savedAt } = useMemo(() => {
    const active = Object.values(items)
      .filter((item) => !item.deletedAt)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    const byIsbn = new Map(
      getAllBooks().filter((book) => book.isbn).map((book) => [book.isbn!, book]),
    );
    const books: Book[] = [];
    const dates = new Map<string, string>();
    let missing = 0;
    for (const item of active) {
      const book = byIsbn.get(item.isbn);
      if (book) {
        books.push(book);
        dates.set(item.isbn, item.createdAt);
      } else {
        missing++;
      }
    }
    return { savedBooks: books, missingCount: missing, savedAt: dates };
  }, [items]);

  const handleExport = useCallback(() => {
    const blob = new Blob([exportJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `我的书单-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setMessage(`已导出 ${count} 本书。`);
  }, [count, exportJSON]);

  const handleImport = useCallback(async (file: File) => {
    try {
      const result = importJSON(await file.text());
      setMessage(
        `导入完成：恢复或新增 ${result.imported} 条，忽略 ${result.ignored} 条已有或删除记录，当前 ${result.activeCount} 本。`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? `导入失败：${error.message}` : "导入失败：文件格式不正确。");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }, [importJSON]);

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1>我的书单</h1>
          <p>
            {count > 0 ? `已收藏 ${count} 本书` : "把感兴趣的书加入这里"}
            {updatedAt && ` · 更新于 ${formatDate(updatedAt)}`}
          </p>
        </div>
        <div className={styles.actions}>
          <button type="button" onClick={handleExport} disabled={count === 0}>导出 JSON</button>
          <button type="button" onClick={() => fileRef.current?.click()}>导入 JSON</button>
          <input
            ref={fileRef}
            className={styles.fileInput}
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleImport(file);
            }}
          />
        </div>
      </header>

      <div className={styles.localNotice}>
        书单保存在当前浏览器。更换设备或清理浏览器数据前，请先导出 JSON 备份。
      </div>
      {persistenceError && <div className={styles.error}>{persistenceError}</div>}
      {message && <div className={styles.message} role="status">{message}</div>}
      {missingCount > 0 && (
        <div className={styles.message}>
          另有 {missingCount} 条书签暂时不在当前馆藏数据中，记录仍保留在导出文件里。
        </div>
      )}

      {savedBooks.length > 0 ? (
        <div className={styles.grid}>
          {savedBooks.map((book) => (
            <div className={styles.item} key={book.isbn}>
              <BookCard book={book} onClick={setModalBook} />
              <div className={styles.savedAt}>
                收藏于 {formatDate(savedAt.get(book.isbn || "") || "")}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>▱</div>
          <h2>书单还是空的</h2>
          <p>浏览图书时点击书签图标，就能把它加入这里。</p>
          <a href="#/">浏览图书</a>
        </div>
      )}

      <BookModal book={modalBook} onClose={() => setModalBook(null)} />
    </main>
  );
}
