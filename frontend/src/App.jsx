import { BrowserRouter, Routes, Route } from "react-router-dom";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./estilos/tema.css";
import ProvedorSessao from "./contexto/ProvedorSessao.jsx";
import AvisoDecisao from "./componentes/AvisoDecisao.jsx";
import Layout from "./componentes/Layout.jsx";
import RotaProtegida from "./componentes/RotaProtegida.jsx";
import Index from "./paginas/Index";
import Entrar from "./paginas/Entrar.jsx";
import Registo from "./paginas/Registo.jsx";
import Recurso from "./paginas/Recurso.jsx";
import AsMinhasReservas from "./paginas/AsMinhasReservas.jsx";
import Utilizadores from "./paginas/Utilizadores.jsx";
import GestaoRecurso from "./paginas/GestaoRecurso.jsx";
import PedidosPendentes from "./paginas/PedidosPendentes.jsx";
import Erro404 from "./paginas/Erro404";
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      {/* À volta do Layout, porque a barra do topo também precisa de saber quem entrou. */}
      <ProvedorSessao>
        <Layout>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/entrar" element={<Entrar />} />
            <Route path="/registo" element={<Registo />} />
            <Route path="/recursos/:id" element={<Recurso />} />
            <Route
              path="/as-minhas-reservas"
              element={
                <RotaProtegida papeis={["ESTUDANTE", "DOCENTE"]}>
                  <AsMinhasReservas />
                </RotaProtegida>
              }
            />
            <Route
              path="/admin/utilizadores"
              element={
                <RotaProtegida papeis={["ADMIN"]}>
                  <Utilizadores />
                </RotaProtegida>
              }
            />
            <Route
              path="/admin/recursos"
              element={
                <RotaProtegida papeis={["ADMIN"]}>
                  <GestaoRecurso />
                </RotaProtegida>
              }
            />
             <Route
              path="/admin/pedidos"
              element={
                <RotaProtegida papeis={["ADMIN"]}>
                  <PedidosPendentes />
                </RotaProtegida>
              }
            />
           <Route path="*" element={<Erro404 />} />
          </Routes>
        </Layout>
        {/* Fora das páginas, para avisar em qualquer uma. */}
        <AvisoDecisao />
      </ProvedorSessao>
    </BrowserRouter>
  </StrictMode>,
);
