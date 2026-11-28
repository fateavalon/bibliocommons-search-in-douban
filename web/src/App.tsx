import { useEffect } from "react";
import {
  HashRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { RecommendPage } from "./pages/RecommendPage";
import { BooksPage } from "./pages/BooksPage";
import { SavedBooksPage } from "./pages/SavedBooksPage";

const DEFAULT_DOCUMENT_TITLE =
  "LINK+ / SCCL / SMCL 中文图书豆瓣评分排行";

function DocumentTitleSync() {
  const location = useLocation();
  useEffect(() => {
    const prefix = location.pathname === "/recommend"
      ? "推荐"
      : location.pathname === "/saved"
        ? "我的书单"
        : "";
    document.title = prefix ? `${prefix} · ${DEFAULT_DOCUMENT_TITLE}` : DEFAULT_DOCUMENT_TITLE;
  }, [location.pathname]);
  return null;
}

export default function App() {
  return (
    <HashRouter>
      <DocumentTitleSync />
      <Navbar />
      <Routes>
        <Route path="/" element={<BooksPage />} />
        <Route path="/recommend" element={<RecommendPage />} />
        <Route path="/saved" element={<SavedBooksPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
