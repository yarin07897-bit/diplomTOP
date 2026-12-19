import Button from "../Button/Button.jsx";
import styles from "./ErrorFallback.module.scss";

// Показывается вместо сломавшегося экрана. error и resetErrorBoundary передаёт react-error-boundary.
export default function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div className={styles.box}>
      <h2>Что-то пошло не так</h2>
      <p className={styles.message}>{error.message}</p>
      <Button variant="primary" onClick={resetErrorBoundary}>Попробовать снова</Button>
    </div>
  );
}
