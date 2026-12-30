// 호스트 화면에서 재료와 메뉴판 설정을 읽고 저장하는 훅
import { useEffect, useState, useSyncExternalStore } from "react";
import { cloudState, subscribeCloud, updateCloud } from "./cloudBar";
import { cloud } from "./firebase";
import { pinShown } from "./guestMenu";
import { loadBar, saveBar, watchBar, type Bar } from "./inventory";

// 저장할 때마다 최신 내용을 다시 읽어서 바꾼다. 화면에 있던 옛 내용으로 저장하면 다른 탭에서 바꾼 것이 지워진다
function useLocalBar() {
  const [bar, setBar] = useState(loadBar);
  useEffect(() => watchBar(() => setBar(loadBar())), []);
  function update(change: (bar: Bar) => Bar) {
    const next = change(pinShown(loadBar()));
    saveBar(next);
    setBar(next);
    return next;
  }
  return [bar, update] as const;
}

export const useCloudState = () => useSyncExternalStore(subscribeCloud, cloudState);

// HostGate가 설정을 다 읽은 뒤에만 호스트 화면을 그리므로 bar는 비어 있지 않다
const useCloudBar = () => [useCloudState().bar!, updateCloud] as const;

export const useBar = cloud ? useCloudBar : useLocalBar;
