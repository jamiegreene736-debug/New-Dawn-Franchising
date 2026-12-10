import { useEffect, useRef } from "react";

type MailTouchActions = {
  mode: "inbox" | "list" | "reader" | "disabled";
  onRefresh: () => void;
  onBack: () => void;
  onSearch: () => void;
  onMessageCommand?: (messageId: string) => void;
};

type Finger = { id: number; x: number; y: number };
type Stroke = {
  mode: MailTouchActions["mode"];
  origin: Finger;
  end: Finger;
  start: number;
  top: boolean;
  turn: Finger | null;
  second: Finger | null;
  canGoBack: boolean;
  messageId?: string;
};

const point = (touch: Touch): Finger => ({
  id: touch.identifier, x: touch.clientX, y: touch.clientY,
});

function near(a: Finger, b: Finger) {
  return Math.hypot(a.x - b.x, a.y - b.y) < 12;
}

function atTop(target: Element, surface: HTMLElement, y: number) {
  let contentTop = surface.getBoundingClientRect().top;
  let clipTop = 0;
  for (let element: Element | null = target; element; element = element.parentElement) {
    if (element.scrollHeight <= element.clientHeight ||
        !/(auto|scroll|overlay)/.test(getComputedStyle(element).overflowY)) continue;
    if (surface.contains(element)) {
      if (element.scrollTop > 1) return false;
      contentTop = Math.max(contentTop, element.getBoundingClientRect().top);
    } else {
      clipTop = Math.max(clipTop, element.getBoundingClientRect().top);
    }
  }
  // The page may have scrolled past its toolbar while the first row is still
  // visible. Use list geometry rather than requiring the whole page to be at 0.
  const top = Math.max(contentTop, clipTop);
  return contentTop >= clipTop - 2 && y >= top && y - top < 100;
}

/** Touch-only shortcuts on the message surface. The visible buttons remain the primary controls. */
export function useMailTouchGestures(actions: MailTouchActions) {
  const ref = useRef<HTMLDivElement>(null);
  const current = useRef(actions);
  current.current = actions;
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let stroke: Stroke | null = null;
    function cancel() { stroke = null; }
    function start(event: TouchEvent) {
      const target = event.target;
      const mode = current.current.mode;
      if (mode === "disabled" || !(target instanceof Element) ||
          target.closest('a,input,select,textarea,button:not([data-mail-gesture-row]),[contenteditable="true"],[role="dialog"]') ||
          document.querySelector('[role="dialog"],dialog[open]') ||
          window.getSelection()?.toString() || event.touches.length > 2) {
        cancel(); return;
      }
      if (event.touches.length === 1 || (event.changedTouches.length === 2 && !stroke)) {
        const first = point(event.touches[0]);
        let canGoBack = mode === "reader" && first.x > 36 && first.x < window.innerWidth - 36;
        for (let element: Element | null = target; canGoBack && element; element = element.parentElement) {
          if (element.scrollWidth > element.clientWidth && /auto|scroll/.test(getComputedStyle(element).overflowX))
            canGoBack = false;
          if (element === root) break;
        }
        stroke = { mode, origin: first, end: first, start: event.timeStamp,
          top: atTop(target, root!, first.y), turn: null, second: null, canGoBack,
          messageId: target.closest<HTMLElement>("[data-mail-gesture-message]")?.dataset.mailGestureMessage };
      }
      if (event.touches.length === 2 && stroke) {
        if (stroke.second || event.timeStamp - stroke.start > 180 || !near(stroke.origin, stroke.end)) {
          cancel(); return;
        }
        const second = Array.from(event.touches).find(t => t.identifier !== stroke!.origin.id);
        if (second) stroke.second = point(second);
      }
    }

    function move(event: TouchEvent) {
      if (!stroke) return;
      if (current.current.mode !== stroke.mode || event.timeStamp - stroke.start > 1200) {
        cancel(); return;
      }
      if (stroke.second) {
        for (const touch of Array.from(event.changedTouches)) {
          const origin = touch.identifier === stroke.origin.id ? stroke.origin : stroke.second;
          if (!near(origin, point(touch))) { cancel(); return; }
        }
        return;
      }
      const finger = point(event.touches[0]);
      stroke.end = finger;
      const dx = finger.x - stroke.origin.x;
      const dy = finger.y - stroke.origin.y;
      if (stroke.top && !stroke.turn && dy >= 40 && Math.abs(dx) <= 22)
        stroke.turn = finger;
      // Only claim downward overscroll from the top. Upward scrolling, text
      // selection, pinch-to-zoom, and swipes beginning at browser edges stay native.
      const pullFromTop = stroke.top && dy > 3 && (stroke.turn || Math.abs(dx) < dy / 2);
      const swipeBack = stroke.canGoBack && dx > 8 && Math.abs(dy) < dx / 3;
      if ((pullFromTop || swipeBack) && event.cancelable) event.preventDefault();
    }

    function end(event: TouchEvent) {
      if (!stroke) return;
      if (current.current.mode !== stroke.mode) { cancel(); return; }
      const elapsed = event.timeStamp - stroke.start;
      if (stroke.second) {
        for (const touch of Array.from(event.changedTouches)) {
          const origin = touch.identifier === stroke.origin.id ? stroke.origin : stroke.second;
          if (!near(origin, point(touch)) || elapsed > 320) { cancel(); return; }
        }
        if (event.cancelable) event.preventDefault();
        if (event.touches.length) return;
        if (stroke.mode === "reader" && stroke.messageId)
          current.current.onMessageCommand?.(stroke.messageId);
        cancel();
        window.dispatchEvent(new Event("new-dawn:open-mail-commands"));
        return;
      }
      const trace = stroke;
      cancel();
      if (elapsed > 1200 || event.touches.length || !event.changedTouches.length) return;
      const last = point(event.changedTouches[0]);
      const dx = last.x - trace.origin.x, dy = last.y - trace.origin.y;
      let action: (() => void) | undefined;
      const command = () => window.dispatchEvent(new Event("new-dawn:open-mail-commands"));
      if (trace.top && trace.turn && dy >= 35 && last.y >= trace.turn.y - 20) {
        const across = last.x - trace.turn.x;
        if (across >= 50) action = command;
        else if (across <= -50 && trace.mode === "inbox") action = current.current.onRefresh;
        else if (Math.abs(dx) <= 22 && dy >= 74)
          action = trace.mode === "reader" ? command : current.current.onSearch;
      } else if (trace.canGoBack && dx >= 85 && Math.abs(dy) < 30) {
        action = current.current.onBack;
      }
      if (!action) return;
      if (event.cancelable) event.preventDefault();
      action();
    }
    root.addEventListener("touchstart", start, { passive: true });
    root.addEventListener("touchmove", move, { passive: false });
    root.addEventListener("touchend", end, { passive: false });
    root.addEventListener("touchcancel", cancel);
    return () => {
      root.removeEventListener("touchstart", start);
      root.removeEventListener("touchmove", move);
      root.removeEventListener("touchend", end);
      root.removeEventListener("touchcancel", cancel);
    };
  }, []);
  return ref;
}
