import { useState } from "react";
import { api, useLoad } from "../../api.js";
import Button from "../Button/Button.jsx";
import styles from "./DiagnosisForm.module.scss";

// Результат диагностики: нужные запчасти, стоимость работ и срок ремонта
export default function DiagnosisForm({ order, onSaved, onCancel }) {
  const parts = useLoad(() => api("/parts/"), []);
  const [lines, setLines] = useState([]); // [{ part: "id", quantity: 1 }]
  const [laborCost, setLaborCost] = useState("");
  const [repairDays, setRepairDays] = useState("");
  const [error, setError] = useState("");

  function changeLine(index, field, value) {
    const newLines = [...lines];
    newLines[index] = { ...newLines[index], [field]: value };
    setLines(newLines);
  }

  function findPart(id) {
    return (parts.data || []).find((p) => String(p.id) === String(id));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (laborCost === "" || laborCost < 0) {
      setError("Укажите стоимость работ");
      return;
    }
    if (repairDays === "" || repairDays < 0) {
      setError("Укажите срок ремонта в днях");
      return;
    }
    for (const line of lines) {
      if (!line.part || line.quantity < 1) {
        setError("У каждой строки должны быть запчасть и количество");
        return;
      }
    }
    const body = {
      items: lines.map((l) => ({ part: Number(l.part), quantity: Number(l.quantity) })),
      labor_cost: laborCost,
      repair_days: Number(repairDays),
    };
    try {
      await api(`/orders/${order.id}/diagnosis/`, "POST", body);
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>Необходимые запчасти</h3>
      {lines.map((line, index) => {
        const part = findPart(line.part);
        const notEnough = part && line.quantity > part.available;
        return (
          <div key={index}>
            <div className={styles.line}>
              <select value={line.part} onChange={(e) => changeLine(index, "part", e.target.value)}>
                <option value="">— запчасть —</option>
                {(parts.data || []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} (доступно {p.available})</option>
                ))}
              </select>
              <input type="number" min="1" value={line.quantity} onChange={(e) => changeLine(index, "quantity", e.target.value)} />
              <Button onClick={() => setLines(lines.filter((l, i) => i !== index))}>×</Button>
            </div>
            {notEnough && <p className={styles.error}>Не хватает {line.quantity - part.available} шт. — будет заявка на закупку</p>}
          </div>
        );
      })}
      <Button onClick={() => setLines([...lines, { part: "", quantity: 1 }])}>+ Добавить запчасть</Button>

      <label className={styles.first}>Стоимость работ, ₽ <input type="number" min="0" value={laborCost} onChange={(e) => setLaborCost(e.target.value)} /></label>
      <label>Срок ремонта, дней <input type="number" min="0" value={repairDays} onChange={(e) => setRepairDays(e.target.value)} /></label>
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.buttons}>
        <Button type="submit" variant="primary">Сохранить диагностику</Button>
        <Button onClick={onCancel}>Отмена</Button>
      </div>
    </form>
  );
}
