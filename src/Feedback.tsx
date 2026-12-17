import {
  useEffect,
  useState,
  useRef,
  useLayoutEffect,
  type ReactNode,
} from "react";
import { CheckCircle2, Undo2, X } from "lucide-react";

export function useNotice() {
  const [notice, show] = useState<{ text: string; undo?: () => void }>();
  const [paused, pause] = useState(false);
  useEffect(() => {
    if (!notice || paused) return;
    const timer = window.setTimeout(
      () => show(undefined),
      notice.undo ? 6500 : 2600,
    );
    return () => window.clearTimeout(timer);
  }, [notice, paused]);
  function notify(text: string, undo?: () => void) {
    pause(false);
    show({ text, undo });
  }
  const dismiss = () => show(undefined);
  const feedback = notice && (
    <div
      className="toast"
      role="status"
      onMouseEnter={() => pause(true)}
      onMouseLeave={() => pause(false)}
      onFocus={() => pause(true)}
      onBlur={() => pause(false)}
    >
      <CheckCircle2 />
      <span>{notice.text}</span>
      {notice.undo && (
        <button
          onClick={() => {
            notice.undo?.();
            dismiss();
          }}
        >
          <Undo2 />
          Annuler
        </button>
      )}
      <button
        className="icon"
        aria-label="Masquer la notification"
        onClick={dismiss}
      >
        <X />
      </button>
    </div>
  );
  return { feedback, notify, dismiss };
}

export function Progress({
  count,
  total,
  label,
}: {
  count: number;
  total: number;
  label: string;
}) {
  return (
    <div className="progress">
      <span>{label}</span>
      <strong>
        {count} / {total}
      </strong>
      <div className="track">
        <div
          style={{
            width: Math.min(100, (100 * count) / Math.max(total, 1)) + "%",
          }}
        />
      </div>
    </div>
  );
}

// Move the existing row from its old position without moving keyboard focus.
export function RankedRow({
  position,
  children,
}: {
  position: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const top = el.offsetTop,
      old = previous.current;
    previous.current = top;
    if (
      old === undefined ||
      old === top ||
      !el.animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const animation = el.animate(
      [
        { transform: "translateY(" + (old - top) + "px)" },
        { transform: "translateY(0)" },
      ],
      { duration: 240, easing: "cubic-bezier(.2,.8,.3,1)" },
    );
    return () => animation.cancel();
  }, [position]);
  return (
    <div className="line" ref={ref}>
      {children}
    </div>
  );
}
