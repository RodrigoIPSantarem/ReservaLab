import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos/tema.css';
import Layout from './componentes/Layout.jsx';
import Index from './paginas/Index';
import Erro404 from './paginas/Erro404';
createRoot(document.getElementById('root')).render(
  <StrictMode>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="*" element={<Erro404 />} />
          </Routes>
        </Layout>
      </BrowserRouter>
  </StrictMode>
)