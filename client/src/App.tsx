import { useState, useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { motion, MotionConfig } from "framer-motion";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ConnectModal } from "@/components/ConnectModal";
import HomePage from "@/pages/home";
import SermonsPage from "@/pages/sermons";
import SermonDetailPage from "@/pages/sermon-detail";
import AnnouncementsPage from "@/pages/announcements";
import AboutPage from "@/pages/about";
import ContactPage from "@/pages/contact";
import AdminLoginPage from "@/pages/admin-login";
import AdminDashboardPage from "@/pages/admin-dashboard";
import NotFound from "@/pages/not-found";
import ScripturePage from "@/pages/scripture";

// Check if we're on the admin subdomain
function isAdminSubdomain(): boolean {
  const hostname = window.location.hostname;
  return hostname.startsWith('admin.') || hostname === 'admin';
}

// Redirect to admin subdomain
function RedirectToAdmin() {
  useEffect(() => {
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    
    // Avoid redirect loop if already on admin
    if (isAdminSubdomain()) return;

    let newHostname = `admin.${hostname}`;
    // Handle www
    if (hostname.startsWith('www.')) {
      newHostname = `admin.${hostname.slice(4)}`;
    }
    
    // Force HTTPS for admin subdomain unless localhost
    const protocol = hostname === 'localhost' ? 'http:' : 'https:';
    
    // Map /admin/login -> /login, /admin/dashboard -> /dashboard
    const path = window.location.pathname.replace(/^\/admin/, '') || '/';
    
    window.location.href = `${protocol}//${newHostname}${port}${path}`;
  }, []);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-pulse">Redirecting to admin dashboard...</div>
    </div>
  );
}

// Public website routes
function PublicRouter({ onConnectClick }: { onConnectClick: () => void }) {
  return (
    <Switch>
      <Route path="/">
        <HomePage onConnectClick={onConnectClick} />
      </Route>
      <Route path="/sermons" component={SermonsPage} />
      <Route path="/sermons/:slug" component={SermonDetailPage} />
      <Route path="/scripture" component={ScripturePage} />
      <Route path="/scripture/:slug" component={ScripturePage} />
      <Route path="/announcements" component={AnnouncementsPage} />
      <Route path="/about" component={AboutPage} />
      <Route path="/contact" component={ContactPage} />
      {/* Redirect legacy admin routes to subdomain */}
      <Route path="/admin/login" component={RedirectToAdmin} />
      <Route path="/admin/dashboard" component={RedirectToAdmin} />
      <Route component={NotFound} />
    </Switch>
  );
}

// Admin subdomain routes (admin.domain.com)
function AdminRouter() {
  return (
    <Switch>
      <Route path="/" component={AdminLoginPage} />
      <Route path="/login" component={AdminLoginPage} />
      <Route path="/dashboard" component={AdminDashboardPage} />
      <Route component={AdminLoginPage} />
    </Switch>
  );
}

// Public website layout with navbar and footer
function PublicLayout() {
  const [location] = useLocation();
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const openConnect = () => setConnectModalOpen(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location]);

  return (
    <>
      <div className="min-h-screen flex flex-col relative">
        <Navbar onConnectClick={openConnect} />
        {/* Opacity only: a transformed wrapper would break sticky and fixed children. */}
        <motion.div key={location} className="flex-1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>
          <PublicRouter onConnectClick={openConnect} />
        </motion.div>
        <Footer />
      </div>
      <ConnectModal open={connectModalOpen} onOpenChange={setConnectModalOpen} />
    </>
  );
}

// Admin layout (no navbar/footer - cleaner admin experience)
function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      {children}
    </div>
  );
}

function App() {
  const isAdmin = isAdminSubdomain();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <TooltipProvider>
            {isAdmin ? (
              <AdminLayout>
                <AdminRouter />
              </AdminLayout>
            ) : (
              <PublicLayout />
            )}
            <Toaster />
          </TooltipProvider>
        </MotionConfig>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
