import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import Layout from "@/components/Layout";

import HomePage from "@/pages/home";
import ServicesPage from "@/pages/services";
import ServiceDetailPage from "@/pages/service-detail";
import WalletPage from "@/pages/wallet";
import WalletRechargePage from "@/pages/wallet-recharge";
import OrdersPage from "@/pages/orders";
import OrderDetailPage from "@/pages/order-detail";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import NotFound from "@/pages/not-found";

import AdminDashboard from "@/pages/admin/index";
import AdminUsers from "@/pages/admin/users";
import AdminServices from "@/pages/admin/services";
import AdminProviders from "@/pages/admin/providers";
import AdminOrders from "@/pages/admin/orders";
import AdminCategories from "@/pages/admin/categories";
import AdminRechargeRequests from "@/pages/admin/recharge-requests";
import AdminBanners from "@/pages/admin/banners";
import AdminSettings from "@/pages/admin/settings";
import AdminAuditLogs from "@/pages/admin/audit-logs";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function ProtectedRoute({ role, children }: { role?: "admin" | "super_admin"; children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) {
    if (typeof window !== "undefined") window.location.href = "/login";
    return null;
  }
  if (role && user.role !== "super_admin" && user.role !== "admin") {
    return (
      <div className="container mx-auto px-4 py-16 text-center" dir="rtl">
        <h2 className="text-xl font-bold">غير مصرح لك بالوصول</h2>
      </div>
    );
  }
  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/services" component={ServicesPage} />
      <Route path="/services/:id" component={ServiceDetailPage} />
      <Route path="/wallet/recharge">
        {() => <ProtectedRoute><WalletRechargePage /></ProtectedRoute>}
      </Route>
      <Route path="/wallet">
        {() => <ProtectedRoute><WalletPage /></ProtectedRoute>}
      </Route>
      <Route path="/orders/:id" component={OrderDetailPage} />
      <Route path="/orders">
        {() => <ProtectedRoute><OrdersPage /></ProtectedRoute>}
      </Route>
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/admin/users">
        {() => <ProtectedRoute role="admin"><AdminUsers /></ProtectedRoute>}
      </Route>
      <Route path="/admin/services">
        {() => <ProtectedRoute role="admin"><AdminServices /></ProtectedRoute>}
      </Route>
      <Route path="/admin/providers">
        {() => <ProtectedRoute role="admin"><AdminProviders /></ProtectedRoute>}
      </Route>
      <Route path="/admin/categories">
        {() => <ProtectedRoute role="admin"><AdminCategories /></ProtectedRoute>}
      </Route>
      <Route path="/admin/orders">
        {() => <ProtectedRoute role="admin"><AdminOrders /></ProtectedRoute>}
      </Route>
      <Route path="/admin/recharge-requests">
        {() => <ProtectedRoute role="admin"><AdminRechargeRequests /></ProtectedRoute>}
      </Route>
      <Route path="/admin/banners">
        {() => <ProtectedRoute role="admin"><AdminBanners /></ProtectedRoute>}
      </Route>
      <Route path="/admin/settings">
        {() => <ProtectedRoute role="admin"><AdminSettings /></ProtectedRoute>}
      </Route>
      <Route path="/admin/audit-logs">
        {() => <ProtectedRoute role="admin"><AdminAuditLogs /></ProtectedRoute>}
      </Route>
      <Route path="/admin">
        {() => <ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Layout>
              <Router />
            </Layout>
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
