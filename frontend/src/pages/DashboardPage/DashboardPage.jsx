import { useAuth } from "../../auth.jsx";
import KeeperDashboard from "./KeeperDashboard.jsx";
import OrdersDashboard from "./OrdersDashboard.jsx";

export default function DashboardPage() {
  const { user } = useAuth();
  return user.role === "storekeeper" ? <KeeperDashboard /> : <OrdersDashboard role={user.role} />;
}
