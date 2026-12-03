import { useCallback, useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function useHorizontalScroll(itemCount: number) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const getItems = useCallback(
    () => Array.from(trackRef.current?.children ?? []).slice(0, itemCount) as HTMLElement[],
    [itemCount]
  );

  const getTrackPadding = useCallback(() => {
    const track = trackRef.current;
    return track ? parseFloat(getComputedStyle(track).paddingLeft) || 0 : 0;
  }, []);

  const update = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < maxScroll - 4);

    const items = getItems();
    if (items.length === 0) return;
    if (el.scrollLeft >= maxScroll - 4) {
      setActiveIndex(items.length - 1);
      return;
    }
    const anchor = el.scrollLeft + getTrackPadding();
    let index = 0;
    items.forEach((item, i) => {
      if (item.offsetLeft - item.offsetWidth / 2 <= anchor) index = i;
    });
    setActiveIndex(index);
  }, [getItems, getTrackPadding]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(el);
    if (trackRef.current) observer?.observe(trackRef.current);
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [update, itemCount]);

  const scrollByPage = useCallback((direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth - 96, 240);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }, []);

  const scrollToIndex = useCallback(
    (index: number) => {
      const el = scrollerRef.current;
      const item = getItems()[index];
      if (!el || !item) return;
      el.scrollTo({
        left: item.offsetLeft - getTrackPadding(),
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    },
    [getItems, getTrackPadding]
  );

  return {
    scrollerRef,
    trackRef,
    canScrollLeft,
    canScrollRight,
    hasOverflow: canScrollLeft || canScrollRight,
    activeIndex,
    scrollByPage,
    scrollToIndex,
  };
}
