import { useState } from "react";
import { api } from "../../api.js";
import Button from "../Button/Button.jsx";
import styles from "./ClientForm.module.scss";

export default function ClientForm({ client, onSaved, onCancel }) {
  const [fullName, setFullName] = useState(client ? client.full_name : "");
  const [phone, setPhone] = useState(client ? client.phone : "");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!fullName || !phone) {
      setError("Заполните ФИО и телефон");
      return;
    }
    const body = { full_name: fullName, phone: phone };
    try {
      if (client) {
        await api(`/clients/${client.id}/`, "PATCH", body);
      } else {
        await api("/clients/", "POST", body);
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>ФИО <input value={fullName} onChange={(e) => setFullName(e.target.value)} /></label>
      <label>Телефон <input value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.buttons}>
        <Button type="submit" variant="primary">Сохранить</Button>
        <Button onClick={onCancel}>Отмена</Button>
      </div>
    </form>
  );
}
