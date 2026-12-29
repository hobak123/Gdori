// 앱을 화면에 띄우고 주소별 화면을 연결하는 시작 파일
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import "./index.css";
import Snow from "./components/Snow";
import { startFizz } from "./lib/fizz";
import CocktailPage from "./pages/CocktailPage";
import EntrancePage from "./pages/EntrancePage";
import MenuPage from "./pages/MenuPage";

startFizz();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Snow />
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<EntrancePage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/menu/:id" element={<CocktailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
