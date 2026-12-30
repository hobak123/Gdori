// 손님 메뉴판을 읽는 훅. 호스트가 바꾸면 새로고침 없이 바뀐다
import { collection, onSnapshot } from "firebase/firestore";
import { useEffect, useState, useSyncExternalStore } from "react";
import { cloud } from "./firebase";
import { guestMenu } from "./guestMenu";
import { loadBar, watchBar } from "./inventory";
import { toMenu, type PublicDoc, type PublicMenu } from "./publicMenu";

type State = { menu: PublicMenu | null; failed: boolean }; // menu가 null이면 아직 읽는 중

let state: State = { menu: null, failed: false };
let started = false;
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  listeners.forEach((tell) => tell());
}

// 화면을 옮겨도 다시 읽지 않도록 한 번만 연결해 계속 쓴다
function subscribe(tell: () => void) {
  if (cloud && !started) {
    started = true;
    onSnapshot(
      collection(cloud.db, "publicMenu"),
      // 인터넷이 끊겨서 비어 있는 것은 빈 메뉴판으로 보지 않는다
      (snap) => (snap.empty && snap.metadata.fromCache ? undefined : set({ menu: toMenu(snap.docs.map((d) => d.data() as PublicDoc)), failed: false })),
      () => { started = false; set({ ...state, failed: true }); },
    );
  }
  listeners.add(tell);
  return () => void listeners.delete(tell);
}

const useCloudMenu = () => useSyncExternalStore(subscribe, () => state);

function useLocalMenu(): State {
  const [menu, setMenu] = useState<PublicMenu>(() => guestMenu(loadBar()));
  useEffect(() => watchBar(() => setMenu(guestMenu(loadBar()))), []);
  return { menu, failed: false };
}

export const useGuestMenu = cloud ? useCloudMenu : useLocalMenu;
