import { Link } from "react-router-dom";
import { api, useLoad } from "../../api.js";
import styles from "./DashboardPage.module.scss";

// Общий каркас дашборда: загрузка, плитки со счётчиками статусов и таблица «что требует внимания».
// Всё, что отличается между ролями, приходит через пропсы.
export default function DashboardView({ endpoint, labels, tileLink, pickTodo, todoTitle, renderRow }) {
    const { data, error } = useLoad(() => api(endpoint), [endpoint]);

    if (error) return <p className={styles.error}>{error}</p>;
    if (!data) return <p>Загрузка…</p>;

    const count = (key) => data.filter((x) => x.status === key).length;
    const todo = pickTodo(data);

    return (
        <>
            <h1>Дашборд</h1>
            <div className={styles.cards}>
                {Object.entries(labels).map(([key, label]) => (
                    <Link key={key} className={styles.card} to={tileLink(key)}>
                        <span className={styles.count}>{count(key)}</span>
                        {label}
                    </Link>
                ))}
            </div>
            <h2>{todoTitle}</h2>
            {todo.length === 0 && <p className={styles.muted}>Пока ничего нет.</p>}
            {todo.length > 0 && (
                <table>
                    <tbody>
                    {todo.map((x) => (
                        <tr key={x.id}>{renderRow(x)}</tr>
                    ))}
                    </tbody>
                </table>
            )}
        </>
    );
}