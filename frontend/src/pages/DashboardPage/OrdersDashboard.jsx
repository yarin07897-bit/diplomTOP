import { Link } from "react-router-dom";
import { STATUS } from "../../constants.js";
import DashboardView from "./DashboardView.jsx";

// Какие заказы «ждут действия» у каждой роли
const TODO = {
  manager: ["client_approval", "ready"],
  engineer: ["new", "diagnostics", "parts_received", "in_repair"],
  admin: ["new", "diagnostics", "awaiting_quote", "client_approval", "purchasing", "parts_received", "in_repair", "ready"],
};

// Дашборд админа, менеджера и инженера: работают с заказами на ремонт
export default function OrdersDashboard({ role }) {
  return (
    <DashboardView
      endpoint="/orders/"
      labels={STATUS}
      tileLink={(key) => `/orders?status=${key}`}
      pickTodo={(orders) => orders.filter((o) => (TODO[role] || []).includes(o.status))}
      todoTitle="Требуют вашего действия"
      renderRow={(o) => (
        <>
          <td><Link to={`/orders/${o.id}`}>Заказ №{o.id}</Link></td>
          <td>{o.model}, {o.client.full_name}</td>
            <td>{STATUS[o.status]}</td>
        </>
      )}
    />
  );
}
