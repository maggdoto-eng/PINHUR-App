import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { GlobalSurveyPopup } from "@/components/programs/GlobalSurveyPopup";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Programs from "./pages/Programs";
import Opportunities from "./pages/Opportunities";
import Projects from "./pages/Projects";
import Challenges from "./pages/Challenges";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";

// Admin pages
import Dashboard from "./pages/admin/Dashboard";
import AdminPrograms from "./pages/admin/Programs";
import Users from "./pages/admin/Users";
import AdminSessions from "./pages/admin/Sessions";
import Posts from "./pages/admin/Posts";
import AdminProjects from "./pages/admin/Projects";
import Events from "./pages/admin/Events";
import AdminOpportunities from "./pages/admin/Opportunities";
import AdminChallenges from "./pages/admin/Challenges";
import Surveys from "./pages/admin/Surveys";
import Notifications from "./pages/admin/Notifications";
import Moderation from "./pages/admin/Moderation";
import Analytics from "./pages/admin/Analytics";
import Settings from "./pages/admin/Settings";
import AdminLogin from "./pages/admin/Login";
import Reports from "./pages/admin/Reports";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <GlobalSurveyPopup />
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/programs" element={<Programs />} />
              <Route path="/opportunities" element={<Opportunities />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/challenges" element={<Challenges />} />
              <Route path="/profile" element={<Profile />} />
              
              {/* Admin routes */}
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
              
              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
