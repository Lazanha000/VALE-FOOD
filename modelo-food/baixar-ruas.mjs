// Gera js/ruas.js: ruas, bairros e CEPs das cidades atendidas.
// Fontes: Correios (via ViaCEP: rua com CEP e bairro) + OpenStreetMap (ruas que os Correios não têm, sem CEP/bairro).
// Uso: node baixar-ruas.mjs                       (baixa tudo de novo, ~5 min por cidade)
//      node baixar-ruas.mjs viacep.json osm.json  (usa listas já baixadas, sem internet)
// Para atender outra cidade: acrescente em CIDADES e rode de novo.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

// prefixo = 5 primeiros números do CEP; varre prefixo-000 a prefixo-999. ibge = código do município (OpenStreetMap).
// bairros = bairros que faltam nos Correios (conferidos à mão; fonte: endereços do OpenStreetMap). Acrescente aqui.
const CIDADES = [
  { nome: 'Araçuaí', uf: 'MG', prefixo: '39600', ibge: '3103405',
    bairros: ['Alto Mercado', 'Alto Santuário', 'Canoeiro', 'Nova Terra', 'Planalto', 'Renascença', 'Santa Teresa',
      'São Francisco', 'Universitários', 'Vila Magnólia'] },
];

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function cepNoViaCep(cep) {
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      if (r.ok) { const j = await r.json(); return j.erro ? null : j; }
    } catch { /* tenta de novo */ }
    await espera(2000);
  }
  throw new Error(`ViaCEP não respondeu para ${cep}. Rode de novo mais tarde.`);
}
async function baixarViaCep() {
  const achados = [];
  for (const c of CIDADES) {
    for (let i = 0; i <= 999; i++) {
      const j = await cepNoViaCep(`${c.prefixo}${String(i).padStart(3, '0')}`);
      if (j) achados.push(j);
      await espera(200); // não sobrecarregar o serviço gratuito
    }
  }
  return achados;
}
async function baixarOsm() {
  const ids = CIDADES.map((c) => c.ibge).join('|');
  const q = `[out:json][timeout:120];rel["boundary"="administrative"]["IBGE:GEOCODIGO"~"^(${ids})$"];map_to_area->.a;way["highway"]["name"](area.a);out tags;`;
  const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }) });
  if (!r.ok) throw new Error(`OpenStreetMap não respondeu (${r.status}). Rode de novo mais tarde.`);
  return r.json();
}

const ler = (f) => (f && existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
const viacep = ler(process.argv[2]) || await baixarViaCep();
const osm = ler(process.argv[3]) || await baixarOsm();

const sem = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
// nome de via que não é endereço de casa (caminho, acesso, sigla de rodovia estadual)
const naoEndereco = /^(estrada|esntrada|para |acesso|antigo|carreirinho|carrerinho|lmg-|mg-|br-)/i;
const acentos = (t) => (t.normalize('NFD').match(/[̀-ͯ]/g) || []).length;

const saida = {};
for (const c of CIDADES) {
  const daqui = viacep.filter((x) => x.localidade === c.nome && x.uf === c.uf && x.cep.replace('-', '').startsWith(c.prefixo));
  const ruas = daqui.filter((x) => x.logradouro)
    .map((x) => [x.cep.replace('-', ''), x.logradouro.trim(), x.bairro.trim(), x.complemento.trim()]);
  // ruas do mapa que os Correios não têm; entre grafias iguais sem acento fica a mais acentuada
  // shortcut: a consulta junta as ruas de todas as cidades da lista; com mais de uma cidade, separar por município
  const conhecidas = new Set(ruas.map((r) => sem(r[1])));
  const doMapa = new Map();
  for (const e of osm.elements || []) {
    const n = String(e.tags?.name || '').trim();
    if (!e.tags?.highway || !n || naoEndereco.test(n) || conhecidas.has(sem(n))) continue;
    if (!doMapa.has(sem(n)) || acentos(n) > acentos(doMapa.get(sem(n)))) doMapa.set(sem(n), n);
  }
  for (const n of doMapa.values()) ruas.push(['', n, '', '']);
  ruas.sort((a, b) => a[1].localeCompare(b[1], 'pt-BR') || a[0].localeCompare(b[0]));
  const bairros = [...new Set([...ruas.map((r) => r[2]).filter(Boolean), ...c.bairros])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const geral = daqui.find((x) => !x.logradouro)?.cep.replace('-', '') || `${c.prefixo}000`;
  saida[c.nome] = { uf: c.uf, cep: geral, bairros, ruas };
  console.log(`${c.nome}: ${conhecidas.size} ruas dos Correios + ${doMapa.size} do mapa, ${bairros.length} bairros`);
}

const hoje = new Date().toISOString().slice(0, 10);
writeFileSync(new URL('./js/ruas.js', import.meta.url), `// GERADO por baixar-ruas.mjs em ${hoje} (Correios via ViaCEP + OpenStreetMap). Não edite à mão: rode o script de novo.
// Cada rua: [CEP, nome, bairro, faixa de números]. CEP e bairro vazios = rua só do mapa.
export const RUAS = ${JSON.stringify(saida)};
`);
