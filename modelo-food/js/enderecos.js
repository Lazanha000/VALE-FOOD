// Endereços prontos das cidades atendidas (lista em js/ruas.js, gerada por baixar-ruas.mjs).
// Tudo local: o CEP não sai do aparelho para nenhum serviço de fora.

import { RUAS } from './ruas.js';
import { digitos } from './utils.js';

const sem = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const nomeCidade = (cidade) => Object.keys(RUAS).find((n) => sem(n) === sem(cidade));

export const cidadesComLista = () => Object.keys(RUAS);
const ruasDa = (cidade) => RUAS[nomeCidade(cidade)]?.ruas || [];
// cidade tem lista de ruas? (cidade de CEP único não tem)
export const temLista = (cidade) => ruasDa(cidade).length > 0;

const unicos = (l) => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'pt-BR'));
export const nomesDeRuas = (cidade) => unicos(ruasDa(cidade).map((r) => r[1]));
export const nomesDeBairros = (cidade) => RUAS[nomeCidade(cidade)]?.bairros || [];

export const ruaExiste = (cidade, rua) => ruasDa(cidade).some((r) => sem(r[1]) === sem(rua));
export const bairroExiste = (cidade, bairro) => nomesDeBairros(cidade).some((b) => sem(b) === sem(bairro));

// rua escolhida -> { cep, bairro } quando não há dúvida (rua longa pode ter vários CEPs ou bairros; rua só do mapa não tem)
export function dadosDaRua(cidade, rua) {
  const l = ruasDa(cidade).filter((r) => r[0] && sem(r[1]) === sem(rua));
  const bairros = new Set(l.map((r) => r[2]));
  return { cep: l.length === 1 ? l[0][0] : '', bairro: bairros.size === 1 ? l[0][2] : '', bairros: [...bairros] };
}

// CEP -> { cidade, uf, rua, bairro } ou null. CEP geral da cidade devolve só a cidade.
export function buscarCep(cep) {
  const d = digitos(cep);
  if (d.length !== 8) return null;
  for (const [cidade, c] of Object.entries(RUAS)) {
    const r = c.ruas.find((x) => x[0] === d);
    if (r) return { cidade, uf: c.uf, rua: r[1], bairro: r[2] };
    if (c.cep === d) return { cidade, uf: c.uf, rua: '', bairro: '' };
  }
  return null;
}

export const mesmoNome = (a, b) => sem(a) === sem(b);
