import { Route, Routes } from "react-router-dom";

import Layout from "@/components/Layout";
import { EmptyState } from "@/components/StateMessages";
import AddReadingsPage from "@/pages/AddReadingsPage";
import FarmDetailPage from "@/pages/FarmDetailPage";
import FarmsPage from "@/pages/FarmsPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<FarmsPage />} />
        <Route path="/farms/:id" element={<FarmDetailPage />} />
        <Route path="/farms/:id/add-readings" element={<AddReadingsPage />} />
        <Route path="*" element={<EmptyState>Page not found.</EmptyState>} />
      </Route>
    </Routes>
  );
}
