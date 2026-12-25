import BarraTopo from "./BarraTopo.jsx";
import "../estilos/layout.css";
export default function Layout({ children }) {
  return (
    <div>
      <BarraTopo />
      <main>{children}</main>
    </div>
  );
}
