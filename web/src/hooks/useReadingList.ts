import { useSyncExternalStore } from "react";
import { readingListStore } from "../readingListStore";

export function useReadingList() {
  const snapshot = useSyncExternalStore(
    readingListStore.subscribe,
    readingListStore.getSnapshot,
    readingListStore.getSnapshot,
  );

  return {
    ...snapshot,
    isSaved: readingListStore.isSaved,
    toggle: readingListStore.toggle,
    remove: readingListStore.remove,
    exportJSON: readingListStore.exportJSON,
    importJSON: readingListStore.importJSON,
  };
}
