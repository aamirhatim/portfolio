import { useMemo } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { FirebaseAppContext } from "./context/firebaseAppContext";
import { getFirebaseApp } from "./lib/firebaseApp";
import { RootLayout } from "./components/templates/RootLayout";
import { HomeSplitLayout } from "./components/templates/HomeSplitLayout";
import { HomePage } from "./components/pages/HomePage";
import { AboutPage } from "./components/pages/AboutPage";
import { ExperiencePage } from "./components/pages/ExperiencePage";
import { ProjectsPage } from "./components/pages/ProjectsPage";

/**
 * Primary application router.
 */
export function App() {
  const firebaseApp = useMemo(() => getFirebaseApp(), []);

  return (
    <FirebaseAppContext.Provider value={firebaseApp}>
      <BrowserRouter>
        <Routes>
          <Route element={<RootLayout />}>
            <Route element={<HomeSplitLayout />}>
              <Route index element={<HomePage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="experience" element={<ExperiencePage />} />
              <Route path="projects/:projectId?" element={<ProjectsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </FirebaseAppContext.Provider>
  );
}
