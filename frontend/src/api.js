import { useEffect, useState } from "react";

// Достаём текст ошибки из ответа сервера
function errorText(data, status) {
  if (!data || typeof data !== "object") return `Ошибка сервера (${status})`;
  if (data.detail) return data.detail;
  return Object.entries(data).map(([field, text]) => `${field}: ${JSON.stringify(text)}`).join("; ");
}

function logout() {
  localStorage.clear();
  window.location.href = "/login";
}

// Получает новый access-токен по refresh-токену. Если несколько запросов ждут обновления,
// отправляем один запрос на всех.
let refreshing = null;

function refreshToken() {
  const refresh = localStorage.getItem("refresh");
  if (!refresh) return Promise.resolve(false);
  if (!refreshing) {
    refreshing = fetch("/api/auth/refresh/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data) localStorage.setItem("token", data.access);
        return Boolean(data);
      })
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

// Запрос к API: api("/orders/"), api("/orders/", "POST", { ... })
export async function api(path, method = "GET", body, isRetry = false) {
  const token = localStorage.getItem("token");
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch("/api" + path, { method, headers, body: body ? JSON.stringify(body) : undefined });

  // access-токен истёк: один раз пробуем обновить его и повторить запрос, иначе выходим
  if (response.status === 401 && token && !path.startsWith("/auth/")) {
    if (!isRetry && (await refreshToken())) {
      return api(path, method, body, true);
    }
    logout();
  }
  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(errorText(data, response.status));
  return data;
}

// Загружает данные при открытии страницы и при изменении deps
export function useLoad(loader, deps) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [counter, setCounter] = useState(0);

  useEffect(() => {
    loader().then((result) => { setData(result); setError(""); }).catch((e) => setError(e.message));
  }, [...deps, counter]);

  return { data, error, reload: () => setCounter(counter + 1) };
}
