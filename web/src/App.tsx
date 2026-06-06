import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { DemoPresentationProvider } from "@/demo/DemoPresentationProvider";
import { DemoScriptBar } from "@/demo/DemoScriptBar";
import { CalendarPage } from "@/pages/CalendarPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { InboxPage } from "@/pages/InboxPage";
import { InventoryPage } from "@/pages/InventoryPage";
import { LeadDetailPage } from "@/pages/LeadDetailPage";

export default function App() {
  return (
    <DemoPresentationProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/campaigns" element={<Navigate to="/inventory" replace />} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/inbox/:leadId" element={<InboxPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/leads/:id" element={<LeadDetailPage />} />
        </Routes>
        <DemoScriptBar />
        <Toaster />
      </BrowserRouter>
    </DemoPresentationProvider>
  );
}
