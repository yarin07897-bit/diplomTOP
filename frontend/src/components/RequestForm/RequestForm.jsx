import { useState } from "react";
import { api, useLoad } from "../../api.js";
import Button from "../Button/Button.jsx";
import styles from "./RequestForm.module.scss";

// Ручная заявка на пополнение склада (без заказа)
export default function RequestForm({ onSaved, onCancel }) {
  const parts = useLoad(() => api("/parts/"), []);
  const [partId, setPartId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!partId) {
      setError("Выберите запчасть");
      return;
    }
    if (quantity < 1) {
      setError("Количество должно быть не меньше 1");
      return;
    }
    try {
      await api("/purchase-requests/", "POST", { part: Number(partId), quantity: Number(quantity) });
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Запчасть
        <select value={partId} onChange={(e) => setPartId(e.target.value)}>
          <option value="">— выберите —</option>
          {(parts.data || []).map((p) => (
            <option key={p.id} value={p.id}>{p.name} (остаток {p.quantity})</option>
          ))}
        </select>
      </label>
      <label>Количество <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.buttons}>
        <Button type="submit" variant="primary">Создать заявку</Button>
        <Button onClick={onCancel}>Отмена</Button>
      </div>
    </form>
  );
}
