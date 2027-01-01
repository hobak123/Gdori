// 영업 상태, 주문, 입장 요청을 실시간으로 읽고 바꾸는 파일. 주문 현황에서 손님은 자기 기기의 주문만, 호스트는 전부 본다
import { collection, deleteDoc, doc, getDocs, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, setDoc, updateDoc, where, writeBatch, type DocumentData, type QuerySnapshot } from "firebase/firestore";
import { ring } from "./alarm";
import { entry, type EntryStatus } from "./entry";
import { cloud } from "./firebase";
import { liveStore } from "./liveStore";
import { nextSession, type Order, type OrderStatus } from "./orders";
import type { GuestPick } from "./picks";
import { askNotify } from "./push";

export type Visitor = { id: string; name: string; status: EntryStatus; createdAt: number };
export type Room = {
  open: boolean | null; // null이면 아직 읽는 중
  session: string | null;
  orders: Order[]; // 오래된 것부터
  visitors: Visitor[]; // 호스트만 읽을 수 있다
  picks: GuestPick[]; // 손님 추천. 먼저 한 것부터
  failed: boolean;
};

const EMPTY: Room = { open: null, session: null, orders: [], visitors: [], picks: [], failed: false };

// 방금 보낸 것은 서버 시각이 아직 없으므로 이 기기의 시각으로 먼저 보여 준다
function read<T extends { createdAt: number }>(snap: QuerySnapshot<DocumentData>): T[] {
  return snap.docs
    .map((d) => {
      const data = d.data({ serverTimestamps: "estimate" });
      return { ...data, id: d.id, createdAt: data.createdAt.toMillis() } as unknown as T;
    })
    .sort((a, b) => a.createdAt - b.createdAt);
}

export const room = liveStore<Room>(EMPTY, (set) => {
  if (!cloud) return;
  const { db } = cloud;
  const patch = (part: Partial<Room>) => set({ ...room.get(), ...part });
  const fail = () => patch({ failed: true });

  // 처음 읽은 것은 이미 있던 것이므로 그 뒤에 새로 들어온 것만 알린다
  function announce(status: string) {
    let first = true;
    return (snap: QuerySnapshot<DocumentData>) => {
      if (!first && snap.docChanges().some((c) => c.type === "added" && c.doc.data().status === status)) ring();
      first = false;
    };
  }

  function watch(uid: string, host: boolean) {
    let session: string | null = null;
    let stopOrders = () => {};
    const stopShop = onSnapshot(doc(db, "shop", "state"), (snap) => {
      if (!snap.exists() && snap.metadata.fromCache) return;
      const next: string | null = snap.data()?.session ?? null;
      patch({ open: snap.data()?.open ?? false, session: next, failed: false });
      if (next === session) return;
      session = next;
      stopOrders();
      patch({ orders: [] });
      const alarm = announce("received");
      stopOrders = onSnapshot(
        query(collection(db, "orders"), where("session", "==", next), ...(host ? [] : [where("uid", "==", uid)])),
        (list) => {
          if (host) alarm(list);
          patch({ orders: read<Order>(list) });
        },
        fail,
      );
    }, fail);
    const stopPicks = onSnapshot(collection(db, "guestPicks"), (list) => patch({ picks: read<GuestPick>(list) }), fail);
    const alarm = announce("waiting");
    const stopVisitors = host
      ? onSnapshot(collection(db, "guests"), (list) => {
          alarm(list);
          patch({ visitors: read<Visitor>(list) });
        }, fail)
      : () => {};
    return () => {
      stopShop();
      stopOrders();
      stopPicks();
      stopVisitors();
    };
  }

  // 승인받기 전에는 읽을 수 없으므로 승인된 뒤에 연결한다
  let who: string | null = null;
  let stop = () => {};
  function follow() {
    const { status, uid, host } = entry.get();
    const now = status === "approved" ? uid : null;
    if (now === who) return;
    who = now;
    stop();
    set(EMPTY);
    stop = now ? watch(now, host) : () => {};
  }
  entry.subscribe(follow);
  follow();
});

const db = () => cloud!.db;

export const newOrderId = () => doc(collection(db(), "orders")).id;

// 같은 id로는 한 건만 생긴다. 인터넷이 끊겨 있으면 이어질 때 자동으로 보내진다
export async function sendOrder(id: string, order: Pick<Order, "nickname" | "menuId" | "menuName" | "quantity" | "note">) {
  await setDoc(doc(db(), "orders", id), {
    ...order,
    uid: entry.get().uid,
    session: room.get().session,
    status: "received",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  askNotify("order", id);
}

// 지난 모임까지의 주문. 볼 때마다 읽는 양이 늘지 않게 최근 것만 읽는다
export const HISTORY_LIMIT = 500;
export const loadHistory = async () => read<Order>(await getDocs(query(collection(db(), "orders"), orderBy("createdAt", "desc"), limit(HISTORY_LIMIT))));

// 호스트만 지울 수 있다. 전부 지워지거나 하나도 지워지지 않는다
export function removeOrders(orders: Order[]) {
  const batch = writeBatch(db());
  for (const { id } of orders) batch.delete(doc(db(), "orders", id));
  return batch.commit();
}

export const cancelMine = (id: string) => updateDoc(doc(db(), "orders", id), { status: "canceled", updatedAt: serverTimestamp() });

// 그사이 손님이 취소했거나 다른 기기에서 바꿨으면 덮어쓰지 않는다
export const moveOrder = ({ id, status }: Order, to: OrderStatus) =>
  runTransaction(db(), async (tx) => {
    const ref = doc(db(), "orders", id);
    if ((await tx.get(ref)).data()?.status === status) tx.update(ref, { status: to, updatedAt: serverTimestamp() });
  });

export const setOpen = (open: boolean) => {
  const { session } = room.get();
  return setDoc(doc(db(), "shop", "state"), { open, session: open ? nextSession(session, Date.now()) : session });
};

export const addPick = (name: string, menuId: string) =>
  setDoc(doc(collection(db(), "guestPicks")), { uid: entry.get().uid, name, menuId, createdAt: serverTimestamp() });
export const removePick = (id: string) => deleteDoc(doc(db(), "guestPicks", id));

export const answerVisitor = (id: string, status: "approved" | "denied") => updateDoc(doc(db(), "guests", id), { status });
// 지우면 그 기기는 다시 입장을 요청해야 한다
export const removeVisitor = (id: string) => deleteDoc(doc(db(), "guests", id));
