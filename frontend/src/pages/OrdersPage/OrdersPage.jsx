import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, useLoad } from "../../api.js";
import { useAuth } from "../../auth.jsx";
import { STATUS } from "../../constants.js";
import Button from "../../components/Button/Button.jsx";
import Modal from "../../components/Modal/Modal.jsx";
import OrderForm from "../../components/OrderForm/OrderForm.jsx";
import styles from "./OrdersPage.module.scss";

export default function OrdersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(params.get("status") || "");
  const [engineerId, setEngineerId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const isStaff = user.role === "manager" || user.role === "admin";

  const orders = useLoad(
    () => api(`/orders/?search=${encodeURIComponent(search)}&status=${status}&engineer=${engineerId}`),
    [search, status, engineerId]
  );
  const users = useLoad(() => (isStaff ? api("/users/") : Promise.resolve([])), [isStaff]);
  const engineers = (users.data || []).filter((u) => u.role === "engineer");

  return (
    <div>
      <h1>Заказы</h1>
      <div className={styles.filters}>
        <input placeholder="Поиск: модель, клиент, телефон" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Все статусы</option>
          {Object.keys(STATUS).map((key) => <option key={key} value={key}>{STATUS[key]}</option>)}
        </select>
        {isStaff && (
          <select value={engineerId} onChange={(e) => setEngineerId(e.target.value)}>
            <option value="">Все инженеры</option>
            {engineers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        )}
        {isStaff && <Button variant="primary" onClick={() => setShowForm(true)}>Принять заказ</Button>}
      </div>

      {orders.error && <p className={styles.error}>{orders.error}</p>}
      {!orders.data && !orders.error && <p>Загрузка…</p>}
      {orders.data && (
        <table>
          <thead>
            <tr><th>№</th><th>Клиент</th><th>Устройство</th><th>Статус</th><th>Инженер</th><th>Готовность</th></tr>
          </thead>
          <tbody>
            {orders.data.map((o) => (
              <tr key={o.id}>
                <td><Link to={`/orders/${o.id}`}>{o.id}</Link></td>
                <td>{o.client.full_name}, {o.client.phone}</td>
                <td>{o.device_type}, {o.model}</td>
                <td>{o.status_display}</td>
                <td>{o.engineer ? o.engineer.name : "не назначен"}</td>
                <td>{o.progress}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showForm && (
        <Modal title="Приём заказа" onClose={() => setShowForm(false)}>
          <OrderForm onSaved={(order) => navigate(`/orders/${order.id}`)} onCancel={() => setShowForm(false)} />
        </Modal>
      )}
    </div>
  );
}
