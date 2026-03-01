import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';

// ── Customer pages (existing location - no need to move) ──────────────────────
import Home from './pages/Home';
import ExplorePage from './pages/ExplorePage';
import RestaurantDetailPage from './pages/RestaurantDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import MyReservationsPage from './pages/MyReservationsPage';

// ── Owner pages (new folder) ──────────────────────────────────────────────────
import OwnerLoginPage from './pages/owner/OwnerLoginPage';
import OwnerRegisterPage from './pages/owner/OwnerRegisterPage';
import OwnerDashboard from './pages/owner/OwnerDashboard';
import RestaurantAdminPage from './pages/owner/RestaurantAdminPage';

// ── Shared pages ──────────────────────────────────────────────────────────────
import ForRestaurants from './pages/shared/ForRestaurants';

// ── Route guards ──────────────────────────────────────────────────────────────

// Blocks non-owners from owner pages
function OwnerRoute({ children }) {
    const { user, loading } = useAuth();
    if (loading) return null;
    if (!user) return <Navigate to="/owner/login" replace />;
    if (!['owner', 'admin'].includes(user.role)) return <Navigate to="/" replace />;
    return children;
}

// Blocks owners/admins from customer pages
function CustomerRoute({ children }) {
    const { user, loading } = useAuth();
    if (loading) return null;
    if (user?.role === 'owner' || user?.role === 'admin') return <Navigate to="/owner/dashboard" replace />;
    return children;
}

// /for-restaurants: redirects logged-in owners to their dashboard
function ForRestaurantsRoute() {
    const { user, loading } = useAuth();
    if (loading) return null;
    if (user?.role === 'owner' || user?.role === 'admin') return <Navigate to="/owner/dashboard" replace />;
    return <ForRestaurants />;
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    {/* ── Customer routes ─────────────────────────────── */}
                    <Route path="/"                element={<CustomerRoute><Home /></CustomerRoute>} />
                    <Route path="/explore"         element={<CustomerRoute><ExplorePage /></CustomerRoute>} />
                    <Route path="/restaurant/:id"  element={<CustomerRoute><RestaurantDetailPage /></CustomerRoute>} />
                    <Route path="/login"           element={<LoginPage />} />
                    <Route path="/register"        element={<RegisterPage />} />
                    <Route path="/profile"         element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                    <Route path="/my-reservations" element={<ProtectedRoute><MyReservationsPage /></ProtectedRoute>} />

                    {/* ── Owner portal routes ─────────────────────────── */}
                    <Route path="/owner/login"          element={<OwnerLoginPage />} />
                    <Route path="/owner/register"       element={<OwnerRegisterPage />} />
                    <Route path="/owner/dashboard"      element={<OwnerRoute><OwnerDashboard /></OwnerRoute>} />
                    <Route path="/owner/restaurant/new" element={<OwnerRoute><RestaurantAdminPage /></OwnerRoute>} />
                    <Route path="/owner/restaurant/:id" element={<OwnerRoute><RestaurantAdminPage /></OwnerRoute>} />

                    {/* ── Shared ─────────────────────────────────────── */}
                    <Route path="/for-restaurants" element={<ForRestaurantsRoute />} />

                    {/* ── Old routes redirect to new paths ───────────── */}
                    <Route path="/admin/restaurant/new" element={<Navigate to="/owner/restaurant/new" replace />} />
                    <Route path="/admin/restaurant/:id" element={<Navigate to="/owner/dashboard" replace />} />

                    {/* ── 404 ────────────────────────────────────────── */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}