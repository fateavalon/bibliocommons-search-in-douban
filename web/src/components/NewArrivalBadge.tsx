import { formatCatalogDate } from "../utils";
import styles from "./NewArrivalBadge.module.css";

interface Props {
  date?: string;
  compact?: boolean;
  onClick?: () => void;
}

export function NewArrivalBadge({ date, compact = false, onClick }: Props) {
  const className = `${styles.badge} ${compact ? styles.compact : ""}`;
  const title = date ? `入库日期：${formatCatalogDate(date)}` : "本次新入库";
  const content = compact ? "新" : "新入库";

  if (onClick) {
    return (
      <button type="button" className={className} title={title} onClick={onClick}>
        {content}
      </button>
    );
  }
  return <span className={className} title={title}>{content}</span>;
}
