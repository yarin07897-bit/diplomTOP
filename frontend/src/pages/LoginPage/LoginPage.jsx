import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api } from "../../api.js";
import { useAuth } from "../../auth.jsx";
import Button from "../../components/Button/Button.jsx";
import styles from "./LoginPage.module.scss";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!username || !password) {
      setError("Введите логин и пароль");
      return;
    }
    if (isRegister) {
      if (password.length < 6) {
        setError("Пароль не короче 6 символов");
        return;
      }
      if (password !== password2) {
        setError("Пароли не совпадают");
        return;
      }
      try {
        await api("/auth/register/", "POST", {
          username: username,
          password: password,
          first_name: firstName,
          last_name: lastName,
        });
        setIsRegister(false);
        setMessage("Аккаунт создан. Войдите; роль назначит администратор.");
      } catch (err) {
        setError(err.message);
      }
    } else {
      try {
        await login(username, password);
        navigate("/");
      } catch (err) {
        setError("Неверный логин или пароль");
      }
    }
  }

  return (
    <div className={styles.box}>
      <h1>Service Desk</h1>
      <div className={styles.tabs}>
        <Button variant={isRegister ? "" : "primary"} onClick={() => setIsRegister(false)}>Вход</Button>
        <Button variant={isRegister ? "primary" : ""} onClick={() => setIsRegister(true)}>Регистрация</Button>
      </div>
      <form onSubmit={handleSubmit}>
        {isRegister && <label>Имя <input value={firstName} onChange={(e) => setFirstName(e.target.value)} /></label>}
        {isRegister && <label>Фамилия <input value={lastName} onChange={(e) => setLastName(e.target.value)} /></label>}
        <label>Логин <input value={username} onChange={(e) => setUsername(e.target.value)} /></label>
        <label>Пароль <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {isRegister && <label>Повторите пароль <input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} /></label>}
        {message && <p>{message}</p>}
        {error && <p className={styles.error}>{error}</p>}
        <Button type="submit" variant="primary">{isRegister ? "Зарегистрироваться" : "Войти"}</Button>
      </form>
    </div>
  );
}
