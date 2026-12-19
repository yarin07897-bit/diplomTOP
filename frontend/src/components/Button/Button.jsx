import styles from "./Button.module.scss";

// variant: "primary" (синяя) или "danger" (красный текст); без variant — обычная кнопка
export default function Button({ variant, type = "button", children, ...props }) {
  const className = variant ? `${styles.button} ${styles[variant]}` : styles.button;
  return (
    <button type={type} className={className} {...props}>
      {children}
    </button>
  );
}
