// 이 기기가 입장 승인을 받았는지 지켜보고, 입장을 요청하는 파일
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { cloud } from "./firebase";
import { liveStore } from "./liveStore";
import { askNotify } from "./push";

export type EntryStatus = "waiting" | "approved" | "denied";
export type Entry = {
  status: "loading" | "none" | "error" | EntryStatus; // none은 아직 요청하지 않음
  uid: string | null;
  host: boolean; // 구글로 로그인한 기기. 진짜 호스트인지는 보안 규칙이 가린다
};

export const entry = liveStore<Entry>({ status: "loading", uid: null, host: false }, (set) => {
  // 연결값이 없으면 이 기기에서만 보는 메뉴판이라 승인이 필요 없다
  if (!cloud) return set({ status: "approved", uid: null, host: false });
  const { auth, db } = cloud;
  let stop = () => {};
  onAuthStateChanged(auth, (user) => {
    stop();
    stop = () => {};
    if (!user) return set({ status: "none", uid: null, host: false });
    const uid = user.uid;
    if (!user.isAnonymous) return set({ status: "approved", uid, host: true });
    set({ status: "loading", uid, host: false });
    stop = onSnapshot(
      doc(db, "guests", uid),
      (snap) => {
        if (snap.exists()) set({ status: snap.data().status as EntryStatus, uid, host: false });
        // 인터넷이 끊겨서 못 읽은 것을 '요청하지 않음'으로 보지 않는다
        else if (!snap.metadata.fromCache) set({ status: "none", uid, host: false });
      },
      () => set({ status: "error", uid, host: false }),
    );
  });
});

export async function requestEntry(name: string) {
  if (!cloud || entry.get().status === "approved") return;
  const user = cloud.auth.currentUser ?? (await signInAnonymously(cloud.auth)).user;
  await setDoc(doc(cloud.db, "guests", user.uid), { name, status: "waiting", createdAt: serverTimestamp() });
  askNotify("guest", user.uid);
}
