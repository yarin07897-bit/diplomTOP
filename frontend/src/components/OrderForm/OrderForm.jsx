import { useState } from "react";
import { api, useLoad } from "../../api.js";
import { DEVICE_TYPES } from "../../constants.js";
import Button from "../Button/Button.jsx";
import styles from "./OrderForm.module.scss";

// Приём нового заказа (без order) или редактирование заказа / назначение инженера (с order)
export default function OrderForm({ order, onSaved, onCancel }) {
  const clients = useLoad(() => (order ? Promise.resolve([]) : api("/clients/")), []);
  const users = useLoad(() => api("/users/"), []);

  const [clientId, setClientId] = useState(order ? order.client.id : "");
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [engineerId, setEngineerId] = useState(order && order.engineer ? order.engineer.id : "");
  const [deviceType, setDeviceType] = useState(order ? order.device_type : DEVICE_TYPES[0]);
  const [model, setModel] = useState(order ? order.model : "");
  const [serial, setSerial] = useState(order ? order.serial_number : "");
  const [problem, setProblem] = useState(order ? order.problem : "");
  const [error, setError] = useState("");

  const engineers = (users.data || []).filter((u) => u.role === "engineer");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!clientId) {
      setError("Выберите клиента");
      return;
    }
    if (clientId === "new" && (!newName || !newPhone)) {
      setError("Укажите ФИО и телефон нового клиента");
      return;
    }
    if (!model || !problem) {
      setError("Заполните модель и описание неполадки");
      return;
    }
    try {
      let id = clientId;
      if (id === "new") {
        const client = await api("/clients/", "POST", { full_name: newName, phone: newPhone });
        id = client.id;
      }
      const body = {
        client: Number(id),
        engineer: engineerId ? Number(engineerId) : null,
        device_type: deviceType,
        model: model,
        serial_number: serial,
        problem: problem,
      };
      let saved;
      if (order) {
        saved = await api(`/orders/${order.id}/`, "PATCH", body);
      } else {
        saved = await api("/orders/", "POST", body);
      }
      onSaved(saved);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {!order && (
        <label>
          Клиент
          <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">— выберите —</option>
            <option value="new">+ Новый клиент</option>
            {(clients.data || []).map((c) => (
              <option key={c.id} value={c.id}>{c.full_name}, {c.phone}</option>
            ))}
          </select>
        </label>
      )}
      {clientId === "new" && (
        <div className={styles.newClient}>
          <label>ФИО <input value={newName} onChange={(e) => setNewName(e.target.value)} /></label>
          <label>Телефон <input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} /></label>
        </div>
      )}
      <label>
        Тип устройства
        <select value={deviceType} onChange={(e) => setDeviceType(e.target.value)}>
          {DEVICE_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <label>Бренд и модель <input value={model} onChange={(e) => setModel(e.target.value)} /></label>
      <label>Серийный номер или IMEI <input value={serial} onChange={(e) => setSerial(e.target.value)} /></label>
      <label>Неполадки и требуемые работы <textarea rows="3" value={problem} onChange={(e) => setProblem(e.target.value)} /></label>
      <label>
        Инженер
        <select value={engineerId} onChange={(e) => setEngineerId(e.target.value)}>
          <option value="">не назначен</option>
          {engineers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </label>
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.buttons}>
        <Button type="submit" variant="primary">{order ? "Сохранить" : "Принять заказ"}</Button>
        <Button onClick={onCancel}>Отмена</Button>
      </div>
    </form>
  );
}
