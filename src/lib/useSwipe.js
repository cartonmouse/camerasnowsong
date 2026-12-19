import { useRef } from "react";

export default function useSwipe(previous, next) {
  const start = useRef(null);
  return {
    onTouchStart(event) {
      start.current = event.touches.length === 1 ? event.touches[0] : null;
    },
    onTouchEnd(event) {
      if (!start.current || event.touches.length) return;
      const dx = event.changedTouches[0].clientX - start.current.clientX;
      const dy = event.changedTouches[0].clientY - start.current.clientY;
      start.current = null;
      if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) {
        dx > 0 ? previous() : next();
      }
    }
  };
}
