// 호스트의 재료와 메뉴판 설정을 Firestore에서 읽고 저장하고, 손님용 메뉴를 함께 고치는 파일
import { onAuthStateChanged } from "firebase/auth";
import { collection, doc, getDocs, onSnapshot, runTransaction, writeBatch, type Firestore } from "firebase/firestore";
import { cloud } from "./firebase";
import { pinShown } from "./guestMenu";
import type { Bar } from "./inventory";
import { changes, publicDocs, same, type PublicDoc, type PublicDocs } from "./publicMenu";

type Change = (bar: Bar) => Bar;
export type CloudState = {
  status: "loading" | "signedOut" | "denied" | "error" | "empty" | "ready";
  bar: Bar | null;
  saveFailed: boolean;
};

let state: CloudState = { status: "loading", bar: null, saveFailed: false };
let server: Bar | null = null; // Firestore에 저장된 내용
let pending: Change[] = []; // 저장 중인 변경. 화면에는 먼저 보여 준다
let queue: Promise<unknown> = Promise.resolve(); // 저장은 누른 순서대로 하나씩 한다
let started = false;
const listeners = new Set<() => void>();

function set(patch: Partial<CloudState>) {
  state = { ...state, ...patch, bar: server && pending.reduce((bar, change) => change(bar), server) };
  listeners.forEach((tell) => tell());
}

const barRef = (db: Firestore) => doc(db, "host", "bar");
const menuRef = (db: Firestore, id: string) => doc(db, "publicMenu", id);

function start({ auth, db }: NonNullable<typeof cloud>) {
  let stop = () => {};
  onAuthStateChanged(auth, (user) => {
    stop();
    stop = () => {};
    server = null;
    if (!user || user.isAnonymous) return set({ status: "signedOut", saveFailed: false });
    set({ status: "loading", saveFailed: false });
    let synced = false;
    stop = onSnapshot(
      barRef(db),
      (snap) => {
        if (!snap.exists()) {
          // 인터넷이 끊겨서 못 읽은 것을 '저장된 설정이 없음'으로 보지 않는다
          if (!snap.metadata.fromCache) set({ status: "empty" });
          return;
        }
        server = snap.data() as Bar;
        set({ status: "ready" });
        if (!synced) enqueue(() => syncMenu(db));
        synced = true;
      },
      (error) => set({ status: error.code === "permission-denied" ? "denied" : "error" }),
    );
  });
}

function enqueue(job: () => Promise<unknown>) {
  const done = queue.then(job);
  queue = done.catch((error) => {
    console.error(error);
    set({ saveFailed: true });
  });
  return queue;
}

// 레시피나 문구가 코드에서 바뀌었을 수 있으므로 호스트가 들어올 때 손님용 메뉴를 한 번 맞춘다
async function syncMenu(db: Firestore) {
  const snap = await getDocs(collection(db, "publicMenu"));
  if (!server) return;
  const before: PublicDocs = Object.fromEntries(snap.docs.map((d) => [d.id, d.data() as PublicDoc]));
  const { save, remove } = changes(before, publicDocs(server));
  if (!save.length && !remove.length) return;
  const batch = writeBatch(db);
  save.forEach((d) => batch.set(menuRef(db, d.id), d));
  remove.forEach((id) => batch.delete(menuRef(db, id)));
  await batch.commit();
}

export function subscribeCloud(tell: () => void) {
  if (cloud && !started) {
    started = true;
    start(cloud);
  }
  listeners.add(tell);
  return () => void listeners.delete(tell);
}
export const cloudState = () => state;

// 저장 직전에 최신 내용을 다시 읽어서 바꾼다. 다른 기기에서 바꾼 것을 지우지 않기 위해서다
export function updateCloud(change: Change): Bar {
  const { db } = cloud!;
  const apply: Change = (bar) => change(pinShown(bar));
  pending = [...pending, apply];
  set({ saveFailed: false });
  enqueue(async () => {
    try {
      server = await runTransaction(db, async (tx) => {
        const before = (await tx.get(barRef(db))).data() as Bar;
        const after = apply(before);
        if (same(before, after)) return before;
        const { save, remove } = changes(publicDocs(before), publicDocs(after));
        tx.set(barRef(db), after);
        save.forEach((d) => tx.set(menuRef(db, d.id), d));
        remove.forEach((id) => tx.delete(menuRef(db, id)));
        return after;
      });
    } finally {
      pending = pending.filter((p) => p !== apply);
      set({});
    }
  });
  return state.bar!;
}

// 처음 한 번, 이 기기의 설정을 올린다. 그사이 다른 기기가 올렸으면 덮어쓰지 않는다
export function uploadBar(bar: Bar) {
  const { db } = cloud!;
  set({ saveFailed: false });
  return enqueue(() =>
    runTransaction(db, async (tx) => {
      if (!(await tx.get(barRef(db))).exists()) tx.set(barRef(db), pinShown(bar));
    }),
  );
}
