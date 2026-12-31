// 새 주문과 입장 요청의 알림음, 진동을 내고 화면이 꺼지지 않게 하는 파일
import { useEffect } from "react";
import { liveStore } from "./liveStore";

let audio: AudioContext | null = null;

// 브라우저는 화면을 한 번 누르기 전에는 소리를 막는다. 뒤로 갔다 오면 다시 막힐 수 있어 누를 때마다 푼다
export const soundOn = liveStore(false, (set) => {
  document.addEventListener("click", () => {
    if (!audio) {
      audio = new AudioContext();
      audio.onstatechange = () => set(audio!.state === "running");
    }
    if (audio.state !== "running") audio.resume().catch(() => {});
  });
});

export function ring() {
  navigator.vibrate?.([200, 100, 200]);
  if (audio?.state !== "running") return;
  [880, 1175, 880, 1175].forEach((pitch, i) => {
    const at = audio!.currentTime + i * 0.22;
    const tone = audio!.createOscillator();
    const volume = audio!.createGain();
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.5, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
    tone.connect(volume).connect(audio!.destination);
    tone.start(at);
    tone.stop(at + 0.2);
  });
}

// 지원하지 않는 기기에서는 아무 일도 하지 않는다
export function useKeepAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let left = false;
    async function hold() {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock?.request("screen");
        if (left) lock?.release();
      } catch {
        // 절전 모드에서는 기기가 거절한다
      }
    }
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      left = true;
      document.removeEventListener("visibilitychange", hold);
      lock?.release();
    };
  }, []);
}
