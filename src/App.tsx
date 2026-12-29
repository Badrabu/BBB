import { BrowserRouter, Route, Routes } from "react-router";
import { MotionConfig } from "motion/react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { HomePage } from "@/pages/public/HomePage";
import { SectionShellPage } from "@/pages/SectionShellPage";

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route
              path="/library"
              element={
                <SectionShellPage
                  sectionLabel="THE LIBRARY"
                  title="The Library"
                  description="Books, publishing and educational projects."
                  canonicalPath="/library"
                  phaseNote="Database-driven books, filters, and previews will be connected in Phases 2 and 3. No fabricated titles are shown."
                />
              }
            />
            <Route
              path="/library/:slug"
              element={
                <SectionShellPage
                  sectionLabel="THE LIBRARY"
                  title="Book Detail"
                  description="Detailed book view powered by Cloudflare D1 and R2."
                  canonicalPath="/library"
                  phaseNote="Dynamic book lookup by slug will be connected in Phases 2 and 3."
                />
              }
            />
            <Route
              path="/workshop"
              element={
                <SectionShellPage
                  sectionLabel="THE WORKSHOP"
                  title="The Workshop"
                  description="Software applications, products and experiments."
                  canonicalPath="/workshop"
                  phaseNote="Database-driven projects with verified development status labels will be connected in Phases 2 and 3."
                />
              }
            />
            <Route
              path="/workshop/:slug"
              element={
                <SectionShellPage
                  sectionLabel="THE WORKSHOP"
                  title="Project Detail"
                  description="Detailed project breakdown, problem statement, architecture, and live links."
                  canonicalPath="/workshop"
                  phaseNote="Dynamic project lookup by slug will be connected in Phases 2 and 3."
                />
              }
            />
            <Route
              path="/expertise"
              element={
                <SectionShellPage
                  sectionLabel="THE EXPERTISE"
                  title="The Expertise"
                  description="Skills, capabilities and supporting evidence."
                  canonicalPath="/expertise"
                  phaseNote="Evidence-based skills and professional profile records will be connected in Phases 2 and 3."
                />
              }
            />
            <Route
              path="/connect"
              element={
                <SectionShellPage
                  sectionLabel="CONNECT"
                  title="Connect"
                  description="Introductions, professional opportunities, collaboration, book enquiries and project feedback."
                  canonicalPath="/connect"
                  phaseNote="Turnstile-protected contact form with D1 storage and Resend email notifications will be connected in Phase 5."
                />
              }
            />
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
                <SectionShellPage
                  sectionLabel="ADMIN"
                  title="Dashboard Overview"
                  description="Protected by Cloudflare Zero Trust Access."
                  canonicalPath="/admin"
                  phaseNote="Admin authentication and CMS dashboard will be built in Phase 4."
                  noIndex
                />
              }
            />
            <Route
              path="library"
              element={
                <SectionShellPage
                  sectionLabel="ADMIN / LIBRARY"
                  title="Library Manager"
                  description="Create, edit, publish, archive, reorder and preview books."
                  canonicalPath="/admin/library"
                  phaseNote="Library CMS workflows will be built in Phase 4."
                  noIndex
                />
              }
            />
            <Route
              path="workshop"
              element={
                <SectionShellPage
                  sectionLabel="ADMIN / WORKSHOP"
                  title="Workshop Manager"
                  description="Create, edit, publish, archive, reorder and preview projects."
                  canonicalPath="/admin/workshop"
                  phaseNote="Workshop CMS workflows will be built in Phase 4."
                  noIndex
                />
              }
            />
            <Route
              path="expertise"
              element={
                <SectionShellPage
                  sectionLabel="ADMIN / EXPERTISE"
                  title="Expertise Manager"
                  description="Manage evidence-based skills, categories and professional profile fields."
                  canonicalPath="/admin/expertise"
                  phaseNote="Expertise CMS workflows will be built in Phase 4."
                  noIndex
                />
              }
            />
            <Route
              path="messages"
              element={
                <SectionShellPage
                  sectionLabel="ADMIN / MESSAGES"
                  title="Contact Inbox"
                  description="Review contact submissions, delivery status and project feedback."
                  canonicalPath="/admin/messages"
                  phaseNote="Contact inbox will be built in Phases 4 and 5."
                  noIndex
                />
              }
            />
            <Route
              path="media"
              element={
                <SectionShellPage
                  sectionLabel="ADMIN / MEDIA"
                  title="Media Library"
                  description="Upload, preview, replace and remove R2 media assets."
                  canonicalPath="/admin/media"
                  phaseNote="R2 media management will be built in Phases 2 and 4."
                  noIndex
                />
              }
            />
            <Route
              path="settings"
              element={
                <SectionShellPage
                  sectionLabel="ADMIN / SETTINGS"
                  title="Website Settings"
                  description="Manage brand bio placeholders, SEO defaults and email notification routing."
                  canonicalPath="/admin/settings"
                  phaseNote="Site settings management will be built in Phase 4."
                  noIndex
                />
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}
export default App;
