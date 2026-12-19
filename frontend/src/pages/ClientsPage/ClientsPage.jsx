import { useState } from "react";
import { api, useLoad } from "../../api.js";
import Button from "../../components/Button/Button.jsx";
import ClientForm from "../../components/ClientForm/ClientForm.jsx";
import Modal from "../../components/Modal/Modal.jsx";
import styles from "./ClientsPage.module.scss";

export default function ClientsPage() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);  // клиент, которого правим
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const clients = useLoad(() => api(`/clients/?search=${encodeURIComponent(search)}`), [search]);

  function openForm(client) {
    setEditing(client);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    clients.reload();
  }

  async function deleteClient(client) {
    if (!window.confirm(`Удалить клиента ${client.full_name}?`)) return;
    try {
      await api(`/clients/${client.id}/`, "DELETE");
      setError("");
      clients.reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1>Клиенты</h1>
      <div className={styles.filters}>
        <input placeholder="Поиск по ФИО или телефону" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button variant="primary" onClick={() => openForm(null)}>Добавить клиента</Button>
      </div>

      {(error || clients.error) && <p className={styles.error}>{error || clients.error}</p>}
      {clients.data && (
        <table>
          <thead><tr><th>ФИО</th><th>Телефон</th><th></th></tr></thead>
          <tbody>
            {clients.data.map((c) => (
              <tr key={c.id}>
                <td>{c.full_name}</td>
                <td>{c.phone}</td>
                <td className={styles.buttons}>
                  <Button onClick={() => openForm(c)}>Изменить</Button>
                  <Button variant="danger" onClick={() => deleteClient(c)}>Удалить</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showForm && (
        <Modal title={editing ? "Клиент" : "Новый клиент"} onClose={() => setShowForm(false)}>
          <ClientForm client={editing} onSaved={closeForm} onCancel={() => setShowForm(false)} />
        </Modal>
      )}
    </div>
  );
}
