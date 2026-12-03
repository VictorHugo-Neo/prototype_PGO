import { useCallback, useEffect, useState } from 'react';

export type KanbanView = 'board' | 'list';

const VIEW_KEY = 'pgo:kanban:view';
const COMPACT_KEY = 'pgo:kanban:compact';
const collapsedKey = (scope: string) => `pgo:kanban:collapsed:${scope}`;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
}

export function useKanbanPreferences(scope: string) {
  const [view, setViewState] = useState<KanbanView>(() => (read<unknown>(VIEW_KEY, 'board') === 'list' ? 'list' : 'board'));
  const [compact, setCompactState] = useState<boolean>(() => read<unknown>(COMPACT_KEY, false) === true);
  const [collapsed, setCollapsed] = useState<string[]>(() => read<string[]>(collapsedKey(scope), []));

  useEffect(() => {
    setCollapsed(read<string[]>(collapsedKey(scope), []));
  }, [scope]);

  const setView = useCallback((next: KanbanView) => {
    setViewState(next);
    write(VIEW_KEY, next);
  }, []);

  const setCompact = useCallback((next: boolean) => {
    setCompactState(next);
    write(COMPACT_KEY, next);
  }, []);

  const updateCollapsed = useCallback(
    (next: string[]) => {
      setCollapsed(next);
      write(collapsedKey(scope), next);
    },
    [scope]
  );

  const toggleCollapsed = useCallback(
    (slug: string) => {
      updateCollapsed(collapsed.includes(slug) ? collapsed.filter((s) => s !== slug) : [...collapsed, slug]);
    },
    [collapsed, updateCollapsed]
  );

  return {
    view,
    setView,
    compact,
    setCompact,
    collapsed,
    isCollapsed: (slug: string) => collapsed.includes(slug),
    toggleCollapsed,
    setCollapsedAll: (slugs: string[]) => updateCollapsed(slugs),
  };
}
