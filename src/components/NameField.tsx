// 별명을 적거나 이 기기에서 썼던 별명 중에 고르는 칸
import { entry } from "../lib/entry";
import { room } from "../lib/room";

export default function NameField({ label, value, onChange }: { label: string; value: string; onChange: (name: string) => void }) {
  const { orders, picks } = room.use();
  const { uid } = entry.use();
  const names = [...new Set([...picks, ...orders].filter((p) => p.uid === uid).map((p) => ("nickname" in p ? p.nickname : p.name)))].slice(-6);
  return (
    <div>
      <label htmlFor="guest-name" className="font-bold">{label}</label>
      <input id="guest-name" autoFocus value={value} onChange={(e) => onChange(e.target.value)} maxLength={10} required autoComplete="off" placeholder="별명" className="mt-1 h-12 w-full rounded-xl border border-cocoa bg-white px-4 placeholder:text-cocoa" />
      {names.length > 0 && (
        <div role="group" aria-label="썼던 별명" className="mt-2 flex flex-wrap gap-2">
          {names.map((name) => (
            <button key={name} type="button" aria-pressed={value === name} onClick={() => onChange(name)} className="min-h-11 rounded-full border border-cocoa px-4 aria-pressed:bg-ink aria-pressed:text-white">{name}</button>
          ))}
        </div>
      )}
    </div>
  );
}
