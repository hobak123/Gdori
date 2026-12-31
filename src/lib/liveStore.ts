// 실시간 데이터를 한 번만 연결해 여러 화면이 함께 읽게 하는 저장소
import { useSyncExternalStore } from "react";

export function liveStore<T>(initial: T, start: (set: (next: T) => void) => void) {
  let state = initial;
  let started = false;
  const listeners = new Set<() => void>();
  const get = () => state;

  function set(next: T) {
    state = next;
    listeners.forEach((tell) => tell());
  }
  function subscribe(tell: () => void) {
    listeners.add(tell);
    if (!started) {
      started = true;
      start(set);
    }
    return () => void listeners.delete(tell);
  }
  return { get, subscribe, use: () => useSyncExternalStore(subscribe, get) };
}
