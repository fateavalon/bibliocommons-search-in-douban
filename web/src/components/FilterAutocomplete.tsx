import { useEffect, useId, useMemo, useRef, useState } from "react";
import styles from "./FilterAutocomplete.module.css";

export interface AutocompleteOption {
  value: string;
  label?: string;
  count: number;
}

interface Props {
  options: AutocompleteOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  emptyText?: string;
}

const MAX_VISIBLE_OPTIONS = 100;

export function FilterAutocomplete({
  options,
  value,
  onChange,
  placeholder,
  emptyText = "无匹配结果",
}: Props) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => setQuery(value), [value]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("zh-CN");
    const matches = normalized
      ? options.filter((option) =>
          (option.label || option.value)
            .toLocaleLowerCase("zh-CN")
            .includes(normalized),
        )
      : options;
    return matches.slice(0, MAX_VISIBLE_OPTIONS);
  }, [options, query]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setQuery(value);
        setOpen(false);
        setActiveIdx(-1);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [value]);

  useEffect(() => {
    if (activeIdx < 0) return;
    const items = listRef.current?.querySelectorAll("[role=option]");
    items?.[activeIdx]?.scrollIntoView({ block: "nearest" });
  }, [activeIdx]);

  function choose(option: AutocompleteOption) {
    onChange(option.value);
    setQuery(option.value);
    setOpen(false);
    setActiveIdx(-1);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIdx((index) => Math.min(index + 1, filtered.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIdx((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && activeIdx >= 0) {
      event.preventDefault();
      if (filtered[activeIdx]) choose(filtered[activeIdx]);
    } else if (event.key === "Escape") {
      setQuery(value);
      setOpen(false);
      setActiveIdx(-1);
    }
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <input
        type="text"
        className={styles.input}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={
          open && activeIdx >= 0 ? `${listId}-${activeIdx}` : undefined
        }
        placeholder={placeholder}
        autoComplete="off"
        value={query}
        onFocus={() => {
          setOpen(true);
          setActiveIdx(-1);
        }}
        onChange={(event) => {
          const next = event.target.value;
          setQuery(next);
          setOpen(true);
          setActiveIdx(-1);
          if (!next) onChange("");
        }}
        onKeyDown={handleKeyDown}
      />
      {(query || value) && (
        <button
          type="button"
          className={styles.clear}
          aria-label="清除筛选"
          onClick={() => {
            setQuery("");
            onChange("");
            setOpen(true);
            setActiveIdx(-1);
          }}
        >
          ×
        </button>
      )}
      {open && (
        <div className={styles.dropdown} id={listId} role="listbox" ref={listRef}>
          {filtered.length === 0 ? (
            <div className={styles.empty}>{emptyText}</div>
          ) : (
            filtered.map((option, index) => (
              <div
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.value === value}
                className={`${styles.item} ${index === activeIdx ? styles.active : ""}`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(option);
                }}
              >
                {option.label || option.value}
                <span className={styles.count}>({option.count})</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
