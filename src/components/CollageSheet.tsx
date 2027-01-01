// 찢어 붙인 종이 모양의 창. GAME 창과 사다리타기가 함께 쓴다
import { useEffect, type ReactNode } from "react";

export default function CollageSheet({ label, width, onClose, children }: { label: string; width: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);
  return (
    <div className="fixed top-0 left-0 z-30 flex h-full w-full items-center justify-center overflow-y-auto bg-ink/50 p-2" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={label} className={`collage-sheet m-auto w-full text-center ${width}`}>{children}</div>
    </div>
  );
}
