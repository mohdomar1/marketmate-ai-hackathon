import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { WorkspaceProvider } from "./context/WorkspaceContext";
import { Layout } from "./components/Layout";
import { LandingPage } from "./pages/LandingPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ProfilePage } from "./pages/ProfilePage";
import { AudiencePage } from "./pages/AudiencePage";
import { CampaignsPage } from "./pages/CampaignsPage";
import { ContentStudioPage } from "./pages/ContentStudioPage";
import { OffersPage } from "./pages/OffersPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { CoachPage } from "./pages/CoachPage";
import { AboutPage } from "./pages/AboutPage";
import { SettingsPage } from "./pages/SettingsPage";

export function App() {
  return (
    <WorkspaceProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/audience" element={<AudiencePage />} />
            <Route path="/campaigns" element={<CampaignsPage />} />
            <Route path="/content" element={<ContentStudioPage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/coach" element={<CoachPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </WorkspaceProvider>
  );
}

export default App;
