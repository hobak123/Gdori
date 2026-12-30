// 호스트 화면 앞에서 구글 로그인과 처음 한 번의 설정 올리기를 처리하는 문
import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { useState } from "react";
import { Link, Outlet } from "react-router";
import { uploadBar } from "../lib/cloudBar";
import { cloud } from "../lib/firebase";
import { shownIds } from "../lib/guestMenu";
import { loadBar } from "../lib/inventory";
import { useCloudState } from "../lib/useBar";

const main = "min-h-12 rounded-full bg-order px-8 text-lg text-white disabled:opacity-50";
const plain = "min-h-11 px-3 text-cocoa underline underline-offset-4";

function CloudGate() {
  const { auth } = cloud!;
  const { status, saveFailed } = useCloudState();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function login() {
    setNotice("");
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      const code = (error as { code?: string }).code ?? "";
      if (/popup-closed|cancelled-popup/.test(code)) return;
      setNotice(code === "auth/popup-blocked" ? "로그인 창이 막혔어요. 팝업을 허용한 뒤 다시 눌러 주세요." : `로그인하지 못했어요. (${code})`);
    }
  }

  async function upload() {
    setBusy(true);
    await uploadBar(loadBar());
    setBusy(false);
  }

  const logout = <button onClick={() => signOut(auth)} className={plain}>로그아웃</button>;
  const failed = saveFailed && <p role="alert" className="font-bold text-order">저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.</p>;

  if (status === "ready")
    return (
      <>
        {failed && <div className="sticky top-0 z-20 bg-white p-3 text-center">{failed}</div>}
        <Outlet />
        <div className="pb-8 text-center">{logout}</div>
      </>
    );

  const local = status === "empty" ? loadBar() : null;
  return (
    <main className="mx-auto max-w-md space-y-5 px-6 py-20 text-center">
      <h1 className="text-3xl">호스트 화면</h1>
      {status === "loading" && <p role="status">불러오는 중이에요.</p>}
      {status === "error" && <p role="alert">설정을 불러오지 못했어요. 새로고침해 주세요.</p>}
      {status === "signedOut" && (
        <>
          <p>호스트의 구글 계정으로 로그인해 주세요.</p>
          <button onClick={login} className={main}>구글로 로그인</button>
        </>
      )}
      {status === "denied" && (
        <>
          <p>이 계정은 호스트로 등록되어 있지 않아요.</p>
          {logout}
        </>
      )}
      {local && (
        <>
          <p>아직 올린 설정이 없어요. 이 기기의 재료 {local.items.length}가지와 메뉴 {shownIds(local).size}가지를 올릴까요?</p>
          <p className="text-cocoa">다른 기기에서 맞춰 두었다면 그 기기에서 올려 주세요.</p>
          <button onClick={upload} disabled={busy} className={main}>이 기기의 설정 올리기</button>
          <div>{logout}</div>
        </>
      )}
      {failed}
      <p role="status" className="text-order">{notice}</p>
      <Link to="/menu" className={`${plain} inline-flex items-center`}>손님 메뉴판 보기</Link>
    </main>
  );
}

export default cloud ? CloudGate : Outlet;
