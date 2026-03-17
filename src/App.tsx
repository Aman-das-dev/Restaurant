import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CartProvider } from "@/contexts/CartContext";
import Navbar from "@/components/Navbar";
import CartDrawer from "@/components/CartDrawer";
import Index from "./pages/Index";
import Menu from "./pages/Menu";
import TrackOrder from "./pages/TrackOrder";
import NotFound from "./pages/NotFound";
import AdminLayout from "./components/admin/AdminLayout";
import AdminDashboard from "./pages/AdminDashboard";
import AdminOrders from "./pages/AdminOrders";
import AdminMenu from "./pages/AdminMenu";
import AdminSiteContent from "./pages/AdminSiteContent";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <CartProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Public site with Navbar */}
            <Route
              path="/"
              element={
                <>
                  <Navbar />
                  <CartDrawer />
                  <Index />
                </>
              }
            />
            <Route
              path="/menu"
              element={
                <>
                  <Navbar />
                  <CartDrawer />
                  <Menu />
                </>
              }
            />
            <Route
              path="/track"
              element={
                <>
                  <Navbar />
                  <CartDrawer />
                  <TrackOrder />
                </>
              }
            />

            {/* Admin — separate layout, no customer navbar */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="menu" element={<AdminMenu />} />
              <Route path="content" element={<AdminSiteContent />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
