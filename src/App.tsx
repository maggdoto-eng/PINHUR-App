import React, { lazy, Suspense, useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, HashRouter, Routes, Route } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { AuthProvider } from "@/contexts/AuthContext";
import { GlobalSurveyPopup } from "@/components/programs/GlobalSurveyPopup";
import HomeGate from "./components/routing/HomeGate";
import ProtectedRoute from "./components/routing/ProtectedRoute";
import PublicOnlyRoute from "./components/routing/PublicOnlyRoute";

// Lazy-load participant-facing pages
const Home = lazy(() => import("./pages/Home"));
const Auth = lazy(() => import("./pages/Auth"));
const Programs = lazy(() => import("./pages/Programs"));
const Opportunities = lazy(() => import("./pages/Opportunities"));
const Projects = lazy(() => import("./pages/Projects"));
const Challenges = lazy(() => import("./pages/Challenges"));
const Profile = lazy(() => import("./pages/Profile"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Lazy-load admin pages (web only)
const AdminLogin = lazy(() => import("./pages/admin/Login"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminPrograms = lazy(() => import("./pages/admin/Programs"));
const Users = lazy(() => import("./pages/admin/Users"));
const AdminSessions = lazy(() => import("./pages/admin/Sessions"));
const Posts = lazy(() => import("./pages/admin/Posts"));
const AdminProjects = lazy(() => import("./pages/admin/Projects"));
const Events = lazy(() => import("./pages/admin/Events"));
const AdminOpportunities = lazy(() => import("./pages/admin/Opportunities"));
const AdminChallenges = lazy(() => import("./pages/admin/Challenges"));
const Surveys = lazy(() => import("./pages/admin/Surveys"));
const Notifications = lazy(() => import("./pages/admin/Notifications"));
const Moderation = lazy(() => import("./pages/admin/Moderation"));
const Analytics = lazy(() => import("./pages/admin/Analytics"));
const Settings = lazy(() => import("./pages/admin/Settings"));
const Reports = lazy(() => import("./pages/admin/Reports"));

// QueryClient defaults tuned for mobile perceived performance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // keep data fresh for 30s
      gcTime: 5 * 60 * 1000, // cache for 5 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1,
    },
  },
});

const Fallback = () => (
  <div style={{ padding: 16, fontSize: 12, opacity: 0.7 }}>Loading…</div>
);

// Mount children after first paint (and idle if available) to reduce TTI
function DeferredMount({ children, delay = 250 }: React.PropsWithChildren<{ delay?: number }>) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const run = () => setTimeout(() => setMounted(true), delay);
    if ("requestIdleCallback" in window) {
      // @ts-ignore
      (window as any).requestIdleCallback(run);
    } else {
      setTimeout(run, 0);
    }
  }, [delay]);
  return mounted ? <>{children}</> : null;
}

function App() {
  const isNative = Capacitor.isNativePlatform();
  const Router = isNative ? HashRouter : BrowserRouter;

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Router>
          <AuthProvider>
            {/* Defer non-critical popup until after first paint/idle */}
            <DeferredMount>
              <GlobalSurveyPopup />
            </DeferredMount>

            <Suspense fallback={<Fallback />}>
              <Routes>
                {/* Gate root: / -> /home if authed, /auth if not */}
                <Route path="/" element={<HomeGate />} />

                {/* Public-only auth route */}
                <Route element={<PublicOnlyRoute />}>
                  <Route path="/auth" element={<Auth />} />
                </Route>

                {/* Participant routes */}
                <Route path="/home" element={<Home />} />
                <Route path="/programs" element={<Programs />} />
                <Route path="/opportunities" element={<Opportunities />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/challenges" element={<Challenges />} />
                <Route path="/profile" element={<Profile />} />

                {/* Admin routes: web only (not included in native bundle path) */}
                {!isNative && (
                  <>
                    <Route path="/admin" element={<AdminLogin />} />
                    <Route path="/admin/dashboard" element={<Dashboard />} />
                    <Route path="/admin/programs" element={<AdminPrograms />} />
                    <Route path="/admin/users" element={<Users />} />
                    <Route path="/admin/sessions" element={<AdminSessions />} />
                    <Route path="/admin/posts" element={<Posts />} />
                    <Route path="/admin/projects" element={<AdminProjects />} />
                    <Route path="/admin/events" element={<Events />} />
                    <Route path="/admin/opportunities" element={<AdminOpportunities />} />
                    <Route path="/admin/challenges" element={<AdminChallenges />} />
                    <Route path="/admin/surveys" element={<Surveys />} />
                    <Route path="/admin/notifications" element={<Notifications />} />
                    <Route path="/admin/moderation" element={<Moderation />} />
                    <Route path="/admin/analytics" element={<Analytics />} />
                    <Route path="/admin/settings" element={<Settings />} />
                    <Route path="/admin/reports" element={<Reports />} />
                  </>
                )}

                {/* Catch-all */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </Router>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
