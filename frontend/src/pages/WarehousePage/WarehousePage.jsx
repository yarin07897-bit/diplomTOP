import { useState } from "react";
import { api, useLoad } from "../../api.js";
import Button from "../../components/Button/Button.jsx";
import Modal from "../../components/Modal/Modal.jsx";
import PartForm from "../../components/PartForm/PartForm.jsx";
import RequestForm from "../../components/RequestForm/RequestForm.jsx";
import styles from "./WarehousePage.module.scss";

// Вкладка "Каталог запчастей"
function Parts() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const parts = useLoad(() => api(`/parts/?search=${encodeURIComponent(search)}`), [search]);

  function openForm(part) {
    setEditing(part);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    parts.reload();
  }

  async function deletePart(part) {
    if (!window.confirm(`Удалить «${part.name}»?`)) return;
    try {
      await api(`/parts/${part.id}/`, "DELETE");
      setError("");
      parts.reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className={styles.filters}>
        <input placeholder="Поиск по названию или категории" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button variant="primary" onClick={() => openForm(null)}>Добавить запчасть</Button>
      </div>

      {(error || parts.error) && <p className={styles.error}>{error || parts.error}</p>}
      {parts.data && (
        <table>
          <thead>
            <tr><th>Название</th><th>Категория</th><th>Цена</th><th>Остаток</th><th>Резерв</th><th>Доступно</th><th></th></tr>
          </thead>
          <tbody>
            {parts.data.map((p) => (
              // если доступных запчастей нет, строка подсвечивается
              <tr key={p.id} className={p.available === 0 ? styles.empty : ""}>
                <td>{p.name}</td>
                <td>{p.category}</td>
                <td>{p.price} ₽</td>
                <td>{p.quantity}</td>
                <td>{p.reserved}</td>
                <td>{p.available}</td>
                <td className={styles.buttons}>
                  <Button onClick={() => openForm(p)}>Изменить</Button>
                  <Button variant="danger" onClick={() => deletePart(p)}>Удалить</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showForm && (
        <Modal title={editing ? "Запчасть" : "Новая запчасть"} onClose={() => setShowForm(false)}>
          <PartForm part={editing} onSaved={closeForm} onCancel={() => setShowForm(false)} />
        </Modal>
      )}
    </div>
  );
}

// Вкладка "Заявки на закупку"
function Requests() {
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const requests = useLoad(() => api("/purchase-requests/"), []);

  // переводит заявку в следующий статус
  async function changeStatus(request, status) {
    const body = { status };
    if (status === "quoted") {
      const days = window.prompt("Срок доставки, дней:");
      if (days === null || days === "") return;
      body.delivery_days = Number(days);
    }
    try {
      await api(`/purchase-requests/${request.id}/`, "PATCH", body);
      setError("");
      requests.reload();
    } catch (err) {
      setError(err.message);
    }
  }

  function closeForm() {
    setShowForm(false);
    requests.reload();
  }

  return (
    <div>
      <div className={styles.filters}>
        <Button variant="primary" onClick={() => setShowForm(true)}>Создать заявку</Button>
      </div>

      {(error || requests.error) && <p className={styles.error}>{error || requests.error}</p>}
      {requests.data && (
        <table>
          <thead>
            <tr><th>Заявка</th><th>Заказ</th><th>Запчасть</th><th>Доставка</th><th>Статус</th><th></th></tr>
          </thead>
          <tbody>
            {requests.data.map((r) => (
              <tr key={r.id}>
                <td>№{r.id}</td>
                <td>{r.order ? `№${r.order}, ${r.device}` : "Пополнение склада"}</td>
                <td>{r.part_name} × {r.quantity}</td>
                <td>{r.delivery_days ? `${r.delivery_days} дн.` : "—"}</td>
                <td>{r.status_display}</td>
                <td>
                  {r.status === "new" && <Button variant="primary" onClick={() => changeStatus(r, "quoted")}>Указать срок</Button>}
                  {r.status === "quoted" && (
                    // заказать можно, когда клиент согласился (или заявка без заказа)
                    <Button variant="primary" disabled={r.order && r.order_status !== "purchasing"} onClick={() => changeStatus(r, "ordered")}>
                      Заказано
                    </Button>
                  )}
                  {r.status === "ordered" && <Button variant="primary" onClick={() => changeStatus(r, "received")}>Получено</Button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showForm && (
        <Modal title="Новая заявка на закупку" onClose={() => setShowForm(false)}>
          <RequestForm onSaved={closeForm} onCancel={() => setShowForm(false)} />
        </Modal>
      )}
    </div>
  );
}

export default function WarehousePage() {
  const [tab, setTab] = useState("parts");

  return (
    <div>
      <h1>Склад и закупки</h1>
      <div className={styles.tabs}>
        <Button variant={tab === "parts" ? "primary" : ""} onClick={() => setTab("parts")}>Каталог запчастей</Button>
        <Button variant={tab === "requests" ? "primary" : ""} onClick={() => setTab("requests")}>Заявки на закупку</Button>
      </div>
      {tab === "parts" ? <Parts /> : <Requests />}
    </div>
  );
}
