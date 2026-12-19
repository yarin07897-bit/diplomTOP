import { Link, useParams } from "react-router-dom";
import { api, useLoad } from "../../api.js";
import OrderActions from "../../components/OrderActions/OrderActions.jsx";
import styles from "./OrderDetailPage.module.scss";

export default function OrderDetailPage() {
  const { id } = useParams();
  const { data: order, error, reload } = useLoad(() => api(`/orders/${id}/`), [id]);

  if (error) return <p className={styles.error}>{error}</p>;
  if (!order) return <p>Загрузка…</p>;

  // в каком состоянии компонент: списан со склада, в резерве или не хватает
  function itemState(item) {
    if (["in_repair", "ready", "issued"].includes(order.status)) return "списан";
    if (item.reserved >= item.quantity) return "в резерве";
    return `не хватает ${item.quantity - item.reserved}`;
  }

  return (
    <div>
      <Link to="/orders">← Все заказы</Link>
      <h1>Заказ №{order.id}: {order.status_display}</h1>

      <div className={styles.columns}>
        <div className={styles.block}>
          <h2>Клиент и устройство</h2>
          <p>{order.client.full_name}, {order.client.phone}</p>
          <p>{order.device_type}: {order.model}</p>
          <p>Серийный номер / IMEI: {order.serial_number || "—"}</p>
          <p>Неполадки: {order.problem}</p>
          <p>Инженер: {order.engineer ? order.engineer.name : "не назначен"}</p>
          <p>Готовность: {order.progress}%</p>
        </div>
        <div className={styles.block}>
          <h2>Действия</h2>
          <OrderActions order={order} onChanged={reload} />
        </div>
      </div>

      <h2>Запчасти и стоимость</h2>
      {order.items.length === 0 ? (
        <p>Диагностика ещё не проведена.</p>
      ) : (
        <div>
          <table>
            <thead><tr><th>Запчасть</th><th>Кол-во</th><th>Цена</th><th>Наличие</th></tr></thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.part_name}</td>
                  <td>{item.quantity}</td>
                  <td>{item.price} ₽</td>
                  <td>{itemState(item)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Работы: {order.labor_cost} ₽, запчасти: {order.parts_cost} ₽, итого: <b>{order.total_cost} ₽</b></p>
          <p>Срок: <b>{order.total_days} дн.</b> (ремонт {order.repair_days}, доставка {order.delivery_days})</p>
        </div>
      )}

      {order.requests.length > 0 && (
        <div>
          <h2>Закупка</h2>
          <table>
            <tbody>
              {order.requests.map((r) => (
                <tr key={r.id}>
                  <td>{r.part_name} × {r.quantity}</td>
                  <td>{r.status_display}</td>
                  <td>{r.delivery_days ? `${r.delivery_days} дн.` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>История</h2>
      <table>
        <tbody>
          {order.events.map((e) => (
            <tr key={e.id}>
              <td>{new Date(e.created_at).toLocaleString("ru-RU")}</td>
              <td>{e.author}</td>
              <td>{e.status_display}</td>
              <td>{e.comment}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
