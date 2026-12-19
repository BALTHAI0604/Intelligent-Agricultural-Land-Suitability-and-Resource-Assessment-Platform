import { useEffect } from "react";
import { Routes, Route, useLocation, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import PublicLayout from "./layouts/PublicLayout";
import AppLayout from "./layouts/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import About from "./pages/About";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import LandManagement from "./pages/LandManagement";
import SoilAnalysis from "./pages/SoilAnalysis";
import ClimateAnalysis from "./pages/ClimateAnalysis";
import WaterAssessment from "./pages/WaterAssessment";
import CropRecommendation from "./pages/CropRecommendation";
import LandSuitability from "./pages/LandSuitability";
import GISMap from "./pages/GISMap";
import Guidance from "./pages/Guidance";
import History from "./pages/History";
import Reports from "./pages/Reports";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Contact from "./pages/Contact";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }, [pathname]);
  return null;
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="text-6xl font-extrabold text-leaf-600">404</p>
      <h1 className="text-2xl font-bold text-leaf-900">{t("common.emptyState")}</h1>
      <Link to="/" className="btn-primary">
        {t("nav.home")}
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/guidance" element={<Guidance />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/lands" element={<LandManagement />} />
          <Route path="/soil" element={<SoilAnalysis />} />
          <Route path="/climate" element={<ClimateAnalysis />} />
          <Route path="/water" element={<WaterAssessment />} />
          <Route path="/crops" element={<CropRecommendation />} />
          <Route path="/suitability" element={<LandSuitability />} />
          <Route path="/map" element={<GISMap />} />
          <Route path="/history" element={<History />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </>
  );
}
