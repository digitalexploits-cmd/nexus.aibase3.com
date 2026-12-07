import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import Founder from "./pages/Founder.tsx";
import ObservabilityDemo from "./pages/ObservabilityDemo.tsx";
import NotFound from "./pages/NotFound.tsx";
import { EnvironmentDock } from "@/components/nexus/EnvironmentDock";
import { RouteSeo } from "@/components/RouteSeo";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <RouteSeo />
        <div className="environment-content-space">
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/founder" element={<Founder />} />
          <Route path="/observability-demo" element={<ObservabilityDemo />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </div>
        <EnvironmentDock />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
