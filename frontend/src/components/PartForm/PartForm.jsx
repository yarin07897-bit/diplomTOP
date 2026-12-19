import { useState } from "react";
import { api } from "../../api.js";
import Button from "../Button/Button.jsx";
import styles from "./PartForm.module.scss";

export default function PartForm({ part, onSaved, onCancel }) {
  const [name, setName] = useState(part ? part.name : "");
  const [category, setCategory] = useState(part ? part.category : "");
  const [price, setPrice] = useState(part ? part.price : "");
  const [quantity, setQuantity] = useState(part ? part.quantity : 0);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name) {
      setError("Укажите название");
      return;
    }
    if (price === "" || price < 0) {
      setError("Укажите цену");
      return;
    }
    if (quantity < 0) {
      setError("Остаток не может быть отрицательным");
      return;
    }
    const body = { name, category, price, quantity };
    try {
      if (part) {
        await api(`/parts/${part.id}/`, "PATCH", body);
      } else {
        await api("/parts/", "POST", body);
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>Название <input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label>Категория <input value={category} onChange={(e) => setCategory(e.target.value)} /></label>
      <label>Цена, ₽ <input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
      <label>Остаток на складе <input type="number" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.buttons}>
        <Button type="submit" variant="primary">Сохранить</Button>
        <Button onClick={onCancel}>Отмена</Button>
      </div>
    </form>
  );
}
