import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { MotionConfig } from "motion/react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { HomePage } from "@/pages/public/HomePage";
import { LibraryPage } from "@/pages/public/LibraryPage";
import { BookDetailPage } from "@/pages/public/BookDetailPage";
import { WorkshopPage } from "@/pages/public/WorkshopPage";
import { ProjectDetailPage } from "@/pages/public/ProjectDetailPage";
import { ExpertisePage } from "@/pages/public/ExpertisePage";
import { CollaboratePage } from "@/pages/public/CollaboratePage";
import { ConnectPage } from "@/pages/public/ConnectPage";
import { SectionShellPage } from "@/pages/SectionShellPage";

const AdminDashboardPage = lazy(() =>
  import("@/pages/admin/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminLibraryPage = lazy(() =>
  import("@/pages/admin/AdminLibraryPage").then((m) => ({
    default: m.AdminLibraryPage,
  }))
);
const AdminWorkshopPage = lazy(() =>
  import("@/pages/admin/AdminWorkshopPage").then((m) => ({
    default: m.AdminWorkshopPage,
  }))
);
const AdminExpertisePage = lazy(() =>
  import("@/pages/admin/AdminExpertisePage").then((m) => ({
    default: m.AdminExpertisePage,
  }))
);
const AdminMessagesPage = lazy(() =>
  import("@/pages/admin/AdminMessagesPage").then((m) => ({
    default: m.AdminMessagesPage,
  }))
);
const AdminMediaPage = lazy(() =>
  import("@/pages/admin/AdminMediaPage").then((m) => ({
    default: m.AdminMediaPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import("@/pages/admin/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

function AdminLoadingFallback() {
  return (
    <div className="py-12 font-mono text-xs uppercase tracking-widest text-muted-foreground">
      Loading CMS module...
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/library/:slug" element={<BookDetailPage />} />
            <Route path="/workshop" element={<WorkshopPage />} />
            <Route path="/workshop/:slug" element={<ProjectDetailPage />} />
            <Route path="/expertise" element={<ExpertisePage />} />
            <Route path="/collaborate" element={<CollaboratePage />} />
            <Route path="/connect" element={<ConnectPage />} />
            <Route
              path="*"
              element={
                <SectionShellPage
                  sectionLabel="404"
                  title="Page Not Found"
                  description="The requested page does not exist on BUILT BY BADRDEEN."
                  canonicalPath="/404"
                  phaseNote="Check the URL or use the navigation above."
                  noIndex
                />
              }
            />
          </Route>

          <Route path="/admin" element={<AdminLayout />}>
            <Route
              index
              element={
                <Suspense fallback={<AdminLoadingFallback />}>
                  <AdminDashboardPage />
                </Suspense>
              }
            />
            <Route
              path="library"
              element={
                <Suspense fallback={<AdminLoadingFallback />}>
                  <AdminLibraryPage />
                </Suspense>
              }
            />
            <Route
              path="workshop"
              element={
                <Suspense fallback={<AdminLoadingFallback />}>
                  <AdminWorkshopPage />
                </Suspense>
              }
            />
            <Route
              path="expertise"
              element={
                <Suspense fallback={<AdminLoadingFallback />}>
                  <AdminExpertisePage />
                </Suspense>
              }
            />
            <Route
              path="messages"
              element={
                <Suspense fallback={<AdminLoadingFallback />}>
                  <AdminMessagesPage />
                </Suspense>
              }
            />
            <Route
              path="media"
              element={
                <Suspense fallback={<AdminLoadingFallback />}>
                  <AdminMediaPage />
                </Suspense>
              }
            />
            <Route
              path="settings"
              element={
                <Suspense fallback={<AdminLoadingFallback />}>
                  <AdminSettingsPage />
                </Suspense>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
