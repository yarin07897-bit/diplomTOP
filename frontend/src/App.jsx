import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Layout from "./components/Layout/Layout.jsx";
import LoginPage from "./pages/LoginPage/LoginPage.jsx";
import DashboardPage from "./pages/DashboardPage/DashboardPage.jsx";
import OrdersPage from "./pages/OrdersPage/OrdersPage.jsx";
import OrderDetailPage from "./pages/OrderDetailPage/OrderDetailPage.jsx";
import ClientsPage from "./pages/ClientsPage/ClientsPage.jsx";
import WarehousePage from "./pages/WarehousePage/WarehousePage.jsx";
import AdminUsersPage from "./pages/AdminUsersPage/AdminUsersPage.jsx";

// Страница только для вошедших пользователей (и только для нужных ролей, если они указаны).
// Админу доступно всё.
function PrivateRoute({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (roles && user.role !== "admin" && !roles.includes(user.role)) return <Navigate to="/" />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/orders" element={<PrivateRoute roles={["manager", "engineer"]}><OrdersPage /></PrivateRoute>} />
        <Route path="/orders/:id" element={<PrivateRoute roles={["manager", "engineer"]}><OrderDetailPage /></PrivateRoute>} />
        <Route path="/clients" element={<PrivateRoute roles={["manager"]}><ClientsPage /></PrivateRoute>} />
        <Route path="/warehouse" element={<PrivateRoute roles={["storekeeper"]}><WarehousePage /></PrivateRoute>} />
        <Route path="/admin/users" element={<PrivateRoute roles={[]}><AdminUsersPage /></PrivateRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
