import { lazy, Suspense, useMemo } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { FirebaseAppContext } from "./context/firebaseAppContext";
import { PaperSheet, Skeleton } from "./design/components";
import { getFirebaseApp } from "./lib/firebaseApp";
import { RootLayout } from "./components/templates/RootLayout";
import { HomeSplitLayout } from "./components/templates/HomeSplitLayout";
import { AdminLayout } from "./components/templates/AdminLayout";
import { AnalyticsTracker } from "./components/atoms/AnalyticsTracker";
import { HomePage } from "./components/pages/HomePage";
import { AboutPage } from "./components/pages/AboutPage";
import { ExperiencePage } from "./components/pages/ExperiencePage";
import { ProjectsPage } from "./components/pages/ProjectsPage";
import { ContactPage } from "./components/pages/ContactPage";

const AdminPage = lazy(() =>
  import("./components/pages/AdminPage").then((m) => ({ default: m.AdminPage }))
);

/**
 * Primary application router.
 */
export function App() {
  const firebaseApp = useMemo(() => getFirebaseApp(), []);

  return (
    <FirebaseAppContext.Provider value={firebaseApp}>
      <BrowserRouter>
        <AnalyticsTracker />
        <Routes>
          <Route element={<RootLayout />}>
            <Route element={<HomeSplitLayout />}>
              <Route index element={<HomePage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="experience" element={<ExperiencePage />} />
              <Route path="projects/:projectId?" element={<ProjectsPage />} />
              <Route path="contact" element={<ContactPage />} />
            </Route>
            <Route
              path="admin"
              element={
                <Suspense
                  fallback={
                    <AdminLayout>
                      <PaperSheet aria-busy={true} padding="editorial">
                        <div className="flex flex-col gap-4">
                          <Skeleton className="w-48! h-8!" />
                          <Skeleton variant="block" className="h-64!" />
                        </div>
                      </PaperSheet>
                    </AdminLayout>
                  }
                >
                  <AdminPage />
                </Suspense>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </FirebaseAppContext.Provider>
  );
}
