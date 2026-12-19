import { useState } from "react";
import { api, useLoad } from "../../api.js";
import { useAuth } from "../../auth.jsx";
import { ROLES } from "../../constants.js";
import Button from "../../components/Button/Button.jsx";
import styles from "./AdminUsersPage.module.scss";

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [error, setError] = useState("");
  const users = useLoad(() => api("/users/"), []);

  async function changeUser(user, data) {
    try {
      await api(`/users/${user.id}/`, "PATCH", data);
      setError("");
      users.reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteUser(user) {
    if (!window.confirm(`Удалить сотрудника ${user.username}?`)) return;
    try {
      await api(`/users/${user.id}/`, "DELETE");
      setError("");
      users.reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1>Сотрудники</h1>

      {(error || users.error) && <p className={styles.error}>{error || users.error}</p>}
      {users.data && (
        <table>
          <thead><tr><th>Сотрудник</th><th>Логин</th><th>Роль</th><th>Статус</th><th></th></tr></thead>
          <tbody>
            {users.data.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.username}</td>
                <td>
                  <select value={u.role} disabled={u.id === me.id} onChange={(e) => changeUser(u, { role: e.target.value })}>
                    {Object.keys(ROLES).map((key) => <option key={key} value={key}>{ROLES[key]}</option>)}
                  </select>
                </td>
                <td>{u.is_active ? "Активен" : "Заблокирован"}</td>
                <td className={styles.buttons}>
                  <Button disabled={u.id === me.id} onClick={() => changeUser(u, { is_active: !u.is_active })}>
                    {u.is_active ? "Заблокировать" : "Разблокировать"}
                  </Button>
                  <Button variant="danger" disabled={u.id === me.id} onClick={() => deleteUser(u)}>Удалить</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
