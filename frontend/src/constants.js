export const STATUS = {
  new: "Принят",
  diagnostics: "На диагностике",
  awaiting_quote: "Ожидает оценки закупки",
  client_approval: "Согласование с клиентом",
  purchasing: "Закупка компонентов",
  parts_received: "Компоненты получены",
  in_repair: "В ремонте",
  ready: "Готов к выдаче",
  issued: "Выдан клиенту",
  cancelled: "Отменён",
};

export const REQUEST_STATUS = { new: "Новая", quoted: "Оценена", ordered: "Заказана", received: "Получена" };

export const ROLES = {
  none: "Без роли",
  admin: "Администратор",
  manager: "Менеджер",
  engineer: "Инженер",
  storekeeper: "Товаровед",
};

export const DEVICE_TYPES = ["Смартфон", "Планшет", "Ноутбук", "Компьютер", "Телевизор", "Другое"];
