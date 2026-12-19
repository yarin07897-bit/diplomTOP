import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api.js";
import { useAuth } from "../../auth.jsx";
import { STATUS } from "../../constants.js";
import Button from "../Button/Button.jsx";
import DiagnosisForm from "../DiagnosisForm/DiagnosisForm.jsx";
import Modal from "../Modal/Modal.jsx";
import OrderForm from "../OrderForm/OrderForm.jsx";
import styles from "./OrderActions.module.scss";

const CAN_CANCEL = ["new", "diagnostics", "awaiting_quote", "client_approval", "purchasing", "parts_received"];

// Кнопки действий над заказом. Какие показать — зависит от роли и статуса заказа.
export default function OrderActions({ order, onChanged }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [modal, setModal] = useState("");  // "", "diagnosis" или "edit"
  const [error, setError] = useState("");

  const status = order.status;
  const isAdmin = user.role === "admin";
  const isEngineer = user.role === "engineer" || isAdmin;
  const isManager = user.role === "manager" || isAdmin;

  // отправляет запрос на смену статуса
  async function sendAction(action, extra) {
    setError("");
    try {
      await api(`/orders/${order.id}/status/`, "POST", { action, ...extra });
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  function updateProgress() {
    const progress = window.prompt("Готовность, % (0–100):", order.progress);
    if (progress === null) return;
    const comment = window.prompt("Комментарий (необязательно):", "");
    sendAction("progress", { progress: Number(progress), comment: comment || "" });
  }

  function cancelOrder() {
    const comment = window.prompt("Причина отмены:", "");
    if (comment !== null) sendAction("cancel", { comment });
  }

  async function deleteOrder() {
    if (!window.confirm("Удалить заказ вместе с историей?")) return;
    try {
      await api(`/orders/${order.id}/`, "DELETE");
      navigate("/orders");
    } catch (err) {
      setError(err.message);
    }
  }

  function forceStatus(newStatus) {
    if (newStatus && window.confirm("Сменить статус заказа?")) {
      sendAction("set", { status: newStatus });
    }
  }

  function closeModal() {
    setModal("");
    onChanged();
  }

  return (
    <div>
      <div className={styles.buttons}>
        {isEngineer && status === "new" && <Button variant="primary" onClick={() => sendAction("start_diagnosis")}>Начать диагностику</Button>}
        {isEngineer && status === "diagnostics" && <Button variant="primary" onClick={() => setModal("diagnosis")}>Внести диагностику</Button>}
        {isManager && status === "client_approval" && <Button variant="primary" onClick={() => sendAction("agree")}>Клиент согласен</Button>}
        {isManager && status === "client_approval" && <Button variant="danger" onClick={() => sendAction("refuse")}>Клиент отказался</Button>}
        {isEngineer && status === "parts_received" && <Button variant="primary" onClick={() => sendAction("start_repair")}>Начать ремонт</Button>}
        {isEngineer && status === "in_repair" && <Button onClick={updateProgress}>Обновить прогресс</Button>}
        {isEngineer && status === "in_repair" && <Button variant="primary" onClick={() => sendAction("ready")}>Готов к выдаче</Button>}
        {isManager && status === "ready" && <Button variant="primary" onClick={() => sendAction("issue")}>Выдать клиенту</Button>}
        {isManager && status !== "issued" && status !== "cancelled" && <Button onClick={() => setModal("edit")}>Изменить / назначить инженера</Button>}
        {isManager && CAN_CANCEL.includes(status) && <Button variant="danger" onClick={cancelOrder}>Отменить заказ</Button>}
        {isAdmin && <Button variant="danger" onClick={deleteOrder}>Удалить заказ</Button>}
      </div>

      {isAdmin && (
        <label className={styles.force}>
          Принудительная смена статуса
          <select value="" onChange={(e) => forceStatus(e.target.value)}>
            <option value="">— выберите —</option>
            {Object.entries(STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      )}

      {error && <p className={styles.error}>{error}</p>}

      {modal === "diagnosis" && (
        <Modal title="Диагностика" onClose={() => setModal("")}>
          <DiagnosisForm order={order} onSaved={closeModal} onCancel={() => setModal("")} />
        </Modal>
      )}
      {modal === "edit" && (
        <Modal title="Данные заказа" onClose={() => setModal("")}>
          <OrderForm order={order} onSaved={closeModal} onCancel={() => setModal("")} />
        </Modal>
      )}
    </div>
  );
}
