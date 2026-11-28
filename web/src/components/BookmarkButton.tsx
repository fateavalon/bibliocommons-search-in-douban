import { useReadingList } from "../hooks/useReadingList";
import styles from "./BookmarkButton.module.css";

interface Props {
  isbn?: string;
  variant?: "overlay" | "compact" | "full";
}

export function BookmarkButton({ isbn, variant = "compact" }: Props) {
  const { isSaved, toggle } = useReadingList();
  const saved = isSaved(isbn);
  const label = saved ? "从我的书单移除" : "加入我的书单";

  return (
    <button
      type="button"
      className={`${styles.button} ${styles[variant]} ${saved ? styles.saved : ""}`}
      aria-label={label}
      aria-pressed={saved}
      title={label}
      disabled={!isbn}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (isbn) toggle(isbn);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.75 3.75h10.5v16.1L12 16.55l-5.25 3.3V3.75Z" />
      </svg>
      {variant === "full" && <span>{saved ? "已加入书单" : "加入书单"}</span>}
    </button>
  );
}
