// Confere a lista de ruas e a busca por CEP. Uso: node testar-enderecos.mjs
import assert from 'node:assert/strict';
import { buscarCep, temLista, ruaExiste, bairroExiste, dadosDaRua, nomesDeRuas, nomesDeBairros } from './js/enderecos.js';

assert.ok(temLista('Araçuaí') && temLista('aracuai'), 'Araçuaí tem lista (com ou sem acento)');
assert.ok(!temLista('Itaobim'), 'cidade sem lista');
assert.ok(nomesDeRuas('Araçuaí').length > 100, 'muitas ruas');
assert.ok(nomesDeBairros('Araçuaí').length >= 18, 'bairros dos Correios + extras');
assert.ok(ruaExiste('Araçuaí', 'Rua Santa Bárbara') || ruaExiste('Araçuaí', 'Rua Topázio'), 'rua só do mapa');

const a = buscarCep('39600-229');
assert.deepEqual(a, { cidade: 'Araçuaí', uf: 'MG', rua: 'Rua A', bairro: 'Nova Esperança' });
assert.equal(buscarCep('39600000').rua, '', 'CEP geral: só a cidade');
assert.equal(buscarCep('01001000'), null, 'CEP de fora');
assert.equal(buscarCep('123'), null, 'CEP incompleto');

assert.ok(ruaExiste('Araçuaí', 'rua a'), 'rua sem maiúscula');
assert.ok(!ruaExiste('Araçuaí', 'Rua Inventada da Silva'), 'rua inventada');
assert.ok(bairroExiste('Araçuaí', 'nova esperanca'), 'bairro sem acento');
assert.equal(dadosDaRua('Araçuaí', 'Rua Inventada').cep, '');
console.log('enderecos: ok');
