import { REQUEST_STATUS } from "../../constants.js";
import DashboardView from "./DashboardView.jsx";

// Дашборд товароведа: работает с заявками на закупку, а не с заказами
export default function KeeperDashboard() {
  return (
    <DashboardView
      endpoint="/purchase-requests/"
      labels={REQUEST_STATUS}
      tileLink={() => "/warehouse"}
      pickTodo={(requests) => requests.filter((r) => r.status !== "received")}
      todoTitle="Заявки в работе"
      renderRow={(r) => (
        <>
          <td>Заявка №{r.id}</td>
          <td>{r.part_name} × {r.quantity}</td>
            <td>{REQUEST_STATUS[r.status]}</td>
        </>
      )}
    />
  );
}
