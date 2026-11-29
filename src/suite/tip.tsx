import { type FocusEvent, type MouseEvent, type ReactNode, useRef, useState } from "react";

export type GaugeLabels = {
  valueLabel?: string;
  bandLabel?: string;
};

type Shown = { text: string; x: number; y: number };
type Target = Element & { getBoundingClientRect(): DOMRect };

export function useTips() {
  const box = useRef<HTMLElement>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const show = (el: Target, text: string) => {
    const at = el.getBoundingClientRect();
    const frame = box.current?.getBoundingClientRect();
    if (!frame) return;
    setShown({ text, x: at.left + at.width / 2 - frame.left, y: at.top - frame.top });
  };
  const hide = () => setShown(null);
  const tip = (text: string, extra?: string) => ({
    tabIndex: 0,
    role: "img",
    "aria-label": text,
    className: extra ? `tk-tipped ${extra}` : "tk-tipped",
    onMouseEnter: (e: MouseEvent<Element>) => show(e.currentTarget, text),
    onFocus: (e: FocusEvent<Element>) => show(e.currentTarget, text),
    onMouseLeave: hide,
    onBlur: hide,
  });
  const layer: ReactNode = shown ? (
    <span className="tk-tip" role="tooltip" style={{ left: shown.x, top: shown.y }}>
      {shown.text}
    </span>
  ) : null;
  return { box, tip, layer };
}
