// 화면이 꺼져 있어도 알림을 받도록 이 기기를 등록하고 해제하는 파일
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { cloud } from "./firebase";

const KEY = "jidori-push"; // 등록한 기기 주소
export const savedPush = () => localStorage.getItem(KEY);
// 아이폰은 홈 화면에 추가한 앱에서만 쓸 수 있다
export const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function connect() {
  const { getMessaging, getToken } = await import("firebase/messaging");
  await navigator.serviceWorker.register("/sw.js");
  const token = await getToken(getMessaging(cloud!.app), { serviceWorkerRegistration: await navigator.serviceWorker.ready });
  const old = savedPush();
  if (old && old !== token) await deleteDoc(doc(cloud!.db, "hostDevices", old));
  await setDoc(doc(cloud!.db, "hostDevices", token), { createdAt: serverTimestamp() });
  localStorage.setItem(KEY, token);
}

// 허락을 묻는 창은 버튼을 누른 순간에만 띄울 수 있어 가장 먼저 묻는다
export async function turnOnPush(): Promise<"on" | "blocked"> {
  if ((await Notification.requestPermission()) !== "granted") return "blocked";
  await connect();
  return "on";
}

// 기기 주소는 가끔 바뀌므로 호스트 화면을 열 때 다시 맞춘다
export async function refreshPush() {
  if (savedPush() && canPush() && Notification.permission === "granted") await connect();
}

export async function turnOffPush() {
  const token = savedPush();
  if (token) await deleteDoc(doc(cloud!.db, "hostDevices", token));
  localStorage.removeItem(KEY);
}

// 호스트에게 알림을 보내 달라고 부탁한다. 실패해도 주문과 입장 요청은 이미 저장돼 있다
export function askNotify(kind: "order" | "guest", id: string) {
  fetch("/api/notify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, id }), keepalive: true }).catch(() => {});
}
