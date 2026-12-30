// 메뉴를 손님 메뉴판에 올리거나 숨기는 스위치
export default function ShowSwitch({ name, on, onChange }: { name: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} aria-label={`${name} 메뉴판에 올리기`} onClick={() => onChange(!on)} className="flex min-h-11 items-center gap-2">
      <span className={`flex h-7 w-12 items-center rounded-full border border-ink px-0.5 ${on ? "justify-end bg-ink" : ""}`}>
        <span className={`size-5 rounded-full ${on ? "bg-white" : "bg-ink"}`} />
      </span>
      {on ? "메뉴판에 올림" : "숨김"}
    </button>
  );
}
