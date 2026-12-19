import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ErrorBoundary } from "react-error-boundary";
import { useAuth } from "../../auth.jsx";
import { ROLES } from "../../constants.js";
import Button from "../Button/Button.jsx";
import ErrorFallback from "../ErrorFallback/ErrorFallback.jsx";
import styles from "./Layout.module.scss";

// какие разделы меню видит каждая роль (админ видит все)
const MENU = [
  { to: "/", label: "Дашборд", roles: ["manager", "engineer", "storekeeper"] },
  { to: "/orders", label: "Заказы", roles: ["manager", "engineer"] },
  { to: "/clients", label: "Клиенты", roles: ["manager"] },
  { to: "/warehouse", label: "Склад и закупки", roles: ["storekeeper"] },
  { to: "/admin/users", label: "Сотрудники", roles: [] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className={styles.layout}>
      <nav className={styles.menu}>
        <b className={styles.logo}>Service Desk</b>
        {MENU.filter((item) => user.role === "admin" || item.roles.includes(user.role)).map((item) => (
          <NavLink key={item.to} to={item.to} end className={({ isActive }) => (isActive ? styles.active : styles.link)}>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main className={styles.content}>
        <div className={styles.topbar}>
          <span>{user.name} · {ROLES[user.role]}</span>
          <Button onClick={handleLogout}>Выйти</Button>
        </div>
        {user.role === "none" ? (
          <p>Роль ещё не назначена. Администратор назначит её, после этого обновите страницу.</p>
        ) : (
          <ErrorBoundary FallbackComponent={ErrorFallback} resetKeys={[location.pathname]}>
            <Outlet />
          </ErrorBoundary>
        )}
      </main>
    </div>
  );
}
