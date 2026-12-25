// Um contexto do React é uma "caixa" de dados que qualquer componente consegue ler,
// sem ser preciso passá-los de pai para filho. Aqui guarda quem tem a sessão aberta.
import { createContext, useContext } from "react";

export const SessaoContexto = createContext(null);

// Uso: const { utilizador, aCarregar, entrar, sair } = useSessao();
export function useSessao() {
  return useContext(SessaoContexto);
}
