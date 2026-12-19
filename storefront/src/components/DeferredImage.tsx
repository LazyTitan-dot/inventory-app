import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

// Both responsive layouts and the inactive shop are mounted at the same time.
// Native lazy loading alone may fetch multiple screens of photos in advance.
const waiting = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | undefined;
export function DeferredImage({ src, srcSet, sizes, style, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const image = ref.current;
    if (!image) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    observer ??= new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        waiting.get(entry.target)?.();
        waiting.delete(entry.target);
        observer?.unobserve(entry.target);
      }
    }, { rootMargin: '120px' });
    waiting.set(image, () => setNear(true));
    observer.observe(image);
    return () => {
      waiting.delete(image);
      observer?.unobserve(image);
    };
  }, []);
  return <img {...props} ref={ref} loading="lazy" decoding="async"
    style={near ? style : { ...style, visibility: 'hidden' }}
    {...(near ? { sizes, srcSet, src } : {})} />;
}
