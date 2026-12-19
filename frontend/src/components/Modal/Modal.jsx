import Button from "../Button/Button.jsx";
import styles from "./Modal.module.scss";

export default function Modal({ title, onClose, children }) {
  return (
    <div className={styles.overlay}>
      <div className={styles.window}>
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <Button onClick={onClose}>×</Button>
        </div>
        {children}
      </div>
    </div>
  );
}
