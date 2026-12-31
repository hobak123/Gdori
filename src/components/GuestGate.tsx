// 승인받은 기기만 메뉴판과 주문 화면을 보게 하는 문
import { Navigate, Outlet } from "react-router";
import { entry } from "../lib/entry";

export default function GuestGate() {
  const { status } = entry.use();
  if (status === "approved") return <Outlet />;
  if (status === "loading") return <p role="status" className="px-6 py-20 text-center">입장 확인 중이에요.</p>;
  return <Navigate to="/" replace />;
}
