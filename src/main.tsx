// 앱을 화면에 띄우고 주소별 화면을 연결하는 시작 파일
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import "./index.css";
import HostGate from "./components/HostGate";
import Snow from "./components/Snow";
import { startFizz } from "./lib/fizz";
import CocktailPage from "./pages/CocktailPage";
import EntrancePage from "./pages/EntrancePage";
import HostMenuPage from "./pages/HostMenuPage";
import IngredientsPage from "./pages/IngredientsPage";
import MenuPage from "./pages/MenuPage";
import RecommendPage from "./pages/RecommendPage";

startFizz();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Snow />
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<EntrancePage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/menu/:id" element={<CocktailPage />} />
        {/* TODO: 3단계에서 /host를 주문 화면으로 바꾸기 */}
        <Route path="/host" element={<Navigate to="/host/ingredients" replace />} />
        <Route element={<HostGate />}>
          <Route path="/host/ingredients" element={<IngredientsPage />} />
          <Route path="/host/recommend" element={<RecommendPage />} />
          <Route path="/host/menu" element={<HostMenuPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
