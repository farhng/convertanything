import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import HomePage from "./pages/HomePage";
import ToolsPage from "./pages/ToolsPage";
import ConverterPage from "./pages/ConverterPage";
import PricingPage from "./pages/PricingPage";
import PdfToolsPage from "./pages/PdfToolsPage";
import PdfToolPage from "./pages/PdfToolPage";
import VideoDownloadPage from "./pages/VideoDownloadPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/tools" element={<ToolsPage />} />
            <Route path="/convert/:slug" element={<ConverterPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/pdf-tools" element={<PdfToolsPage />} />
            <Route path="/pdf/:slug" element={<PdfToolPage />} />
            <Route path="/download/:slug" element={<VideoDownloadPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
