import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import InstallBanner from "./components/InstallBanner";
import { AvailableRequestsPage } from "./pages/AvailableRequestsPage";
import { ChatsPage } from "./pages/ChatsPage";
import { CreateRequestPage } from "./pages/CreateRequestPage";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { HistoryPage } from "./pages/HistoryPage";
import { MyDeliveriesPage } from "./pages/MyDeliveriesPage";
import { MyRequestsPage } from "./pages/MyRequestsPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { SettingsPage } from "./pages/SettingsPage";
import { WalletPage } from "./pages/WalletPage";
import { GuestRoute } from "./routes/GuestRoute";
import { ProtectedRoute } from "./routes/ProtectedRoute";

export default function App() {
    return (
        <>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />

                <Route element={<GuestRoute />}>
                    <Route path="/login" element={<AuthPage />} />
                    <Route path="/register" element={<AuthPage />} />
                </Route>

                <Route path="/app" element={<ProtectedRoute />}>
                    <Route element={<AppShell />}>
                        {/* Automatically routes to Home (Dashboard) */}
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<DashboardPage />} />

                        <Route path="create" element={<CreateRequestPage />} />
                        <Route path="available" element={<AvailableRequestsPage />} />
                        <Route path="requests" element={<MyRequestsPage />} />
                        <Route path="deliveries" element={<MyDeliveriesPage />} />
                        <Route path="history" element={<HistoryPage />} />
                        <Route path="chats" element={<ChatsPage />} />
                        <Route path="orders/:orderId" element={<OrderDetailPage />} />
                        <Route path="wallet" element={<WalletPage />} />
                        <Route path="settings" element={<SettingsPage />} />
                    </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <InstallBanner />
        </>
    );
}
