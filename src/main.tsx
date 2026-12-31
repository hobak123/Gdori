// 앱을 화면에 띄우고 주소별 화면을 연결하는 시작 파일
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import "./index.css";
import GuestGate from "./components/GuestGate";
import HostGate from "./components/HostGate";
import Snow from "./components/Snow";
import { cloud } from "./lib/firebase";
import { startFizz } from "./lib/fizz";
import CocktailPage from "./pages/CocktailPage";
import EntrancePage from "./pages/EntrancePage";
import FamePage from "./pages/FamePage";
import HistoryPage from "./pages/HistoryPage";
import HostMenuPage from "./pages/HostMenuPage";
import HostOrdersPage from "./pages/HostOrdersPage";
import IngredientsPage from "./pages/IngredientsPage";
import MenuPage from "./pages/MenuPage";
import MyOrdersPage from "./pages/MyOrdersPage";
import RecommendPage from "./pages/RecommendPage";

startFizz();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Snow />
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<EntrancePage />} />
        <Route element={<GuestGate />}>
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/menu/:id" element={<CocktailPage />} />
          <Route path="/my" element={<MyOrdersPage />} />
          {cloud && <Route path="/fame" element={<FamePage />} />}
        </Route>
        <Route element={<HostGate />}>
          <Route path="/host" element={cloud ? <HostOrdersPage /> : <Navigate to="/host/ingredients" replace />} />
          <Route path="/host/ingredients" element={<IngredientsPage />} />
          <Route path="/host/recommend" element={<RecommendPage />} />
          <Route path="/host/menu" element={<HostMenuPage />} />
          {cloud && <Route path="/host/history" element={<HistoryPage />} />}
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
