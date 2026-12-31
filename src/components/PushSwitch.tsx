// 화면이 꺼져 있을 때도 알림을 받을지 켜고 끄는 버튼
import { useEffect, useState } from "react";
import { canPush, refreshPush, savedPush, turnOffPush, turnOnPush } from "../lib/push";

export default function PushSwitch() {
  const [on, setOn] = useState(() => !!savedPush());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    refreshPush().catch(() => setNotice("꺼진 화면 알림을 확인하지 못했어요. 껐다가 다시 켜 주세요."));
  }, []);

  async function toggle() {
    setBusy(true);
    setNotice("");
    try {
      if (on) {
        await turnOffPush();
        setOn(false);
      } else if ((await turnOnPush()) === "on") setOn(true);
      else setNotice("알림이 막혀 있어요. 휴대폰 설정에서 지도리 호스트의 알림을 허용해 주세요.");
    } catch {
      setNotice("알림을 바꾸지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
    }
    setBusy(false);
  }

  if (!canPush()) return <p className="mt-1 text-cocoa">화면이 꺼져도 오는 알림은 홈 화면에 추가한 앱에서 켤 수 있어요.</p>;
  return (
    <>
      <button aria-pressed={on} disabled={busy} onClick={toggle} className="mt-2 min-h-11 rounded-full border border-cocoa px-4 aria-pressed:bg-ink aria-pressed:text-white disabled:opacity-50">
        {busy ? "바꾸는 중" : on ? "화면이 꺼져도 알림 받는 중" : "화면이 꺼져도 알림 받기"}
      </button>
      <p role="status" className="mt-1 text-order">{notice}</p>
    </>
  );
}
