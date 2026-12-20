import "./styles/common.css";

import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";

import LoginPage from "./pages/LoginPage/LoginPage";
import HomePage from "./pages/HomePage/HomePage";
import MangaListPage from "./pages/MangaListPage/MangaListPage";
import MemoPage from "./pages/MemoPage/MemoPage"
import StoryCreatePage from "./pages/StoryCreatePage/StoryCreatePage";
import RegisterPage from "./pages/RegisterPage/RegisterPage";
import ComingSoonPage from "./pages/ComingSoonPage/ComingSoonPage";
import MaterialPage from "./pages/MaterialPage/MaterialPage";
import ProtectedRoute from "./components/auth/ProtectedRoute";

// 漫画作成画面はキャンバスのライブラリ（Konva）を使うので、開いたときにだけ読み込む（ほかの画面を軽くする）
const CreateMangaPage = lazy(() => import("./pages/CreateMangaPage/CreateMangaPage"));

function App() {

  return (
    <BrowserRouter>

      <Routes>

        <Route path="/" element={ <LoginPage /> } />

        <Route path="/register" element={ <RegisterPage /> } />


        <Route element={<ProtectedRoute />}>

          <Route path="/home" element={<HomePage />} />

          <Route path="/MemoPage" element={<MemoPage />} />

          <Route path="/StoryCreatePage" element={ <StoryCreatePage />} />

          <Route path="/MangaListPage" element={<MangaListPage />} />

          {/* ストーリー選択画面は漫画一覧に作り替えた。古いブックマークから来た人を案内する */}
          <Route path="/TopicChoice" element={<Navigate to="/MangaListPage" replace />} />

          <Route path="/CreateMangaPage" element={<Suspense fallback={null}><CreateMangaPage /></Suspense>} />

          {/* 左のメニューの「イラスト」は、素材画面（Material.md） */}
          <Route path="/IllustrationPage" element={<MaterialPage />} />

          <Route path="/BlankBoardPage" element={<ComingSoonPage title="白紙ボード" />} />

        </Route>
        
        
      </Routes>

    </BrowserRouter>
  );
}

export default App;