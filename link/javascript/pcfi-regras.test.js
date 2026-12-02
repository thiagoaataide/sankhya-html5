'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const regras = require('./pcfi-regras.js');

test('statusAposInspecao returns AT when one received item has divergence E', function () {
  assert.equal(regras.statusAposInspecao([{ QTDRECEBIDA: 2, DIVERGENCIA: 'E' }]), 'AT');
});

test('statusAposInspecao returns C when every received item has divergence N', function () {
  assert.equal(regras.statusAposInspecao([
    { QTDRECEBIDA: 1, DIVERGENCIA: 'N' },
    { QTDRECEBIDA: 4, DIVERGENCIA: 'N' }
  ]), 'C');
});

test('statusAposInspecao returns C when an unreceived item has divergence E and the received item is N', function () {
  assert.equal(regras.statusAposInspecao([
    { QTDRECEBIDA: 0, DIVERGENCIA: 'E' },
    { QTDRECEBIDA: 3, DIVERGENCIA: 'N' }
  ]), 'C');
});

test('statusAposInspecao returns AT when the only received divergence is A', function () {
  assert.equal(regras.statusAposInspecao([{ QTDRECEBIDA: 2, DIVERGENCIA: 'A' }]), 'AT');
});

test('statusAposInspecao returns AT when received items mix N and Q', function () {
  assert.equal(regras.statusAposInspecao([
    { QTDRECEBIDA: 1, DIVERGENCIA: 'N' },
    { QTDRECEBIDA: 2, DIVERGENCIA: 'Q' }
  ]), 'AT');
});

test("statusItem('N') is L", function () {
  assert.equal(regras.statusItem('N'), 'L');
});

test('statusItem returns P for E, Q and A', function () {
  assert.equal(regras.statusItem('E'), 'P');
  assert.equal(regras.statusItem('Q'), 'P');
  assert.equal(regras.statusItem('A'), 'P');
});

test('gravaStatusItem(0) is false and gravaStatusItem(1) is true', function () {
  assert.equal(regras.gravaStatusItem(0), false);
  assert.equal(regras.gravaStatusItem(1), true);
});

test('pendenteLinha(10, 4) is 6', function () {
  assert.equal(regras.pendenteLinha(10, 4), 6);
});

test('pendenteLinha(10, 12) is -2', function () {
  assert.equal(regras.pendenteLinha(10, 12), -2);
});

test('entraNoSaldo is false for CA and true for N, AI, AT, C', function () {
  assert.equal(regras.entraNoSaldo('CA'), false);
  assert.equal(regras.entraNoSaldo('N'), true);
  assert.equal(regras.entraNoSaldo('AI'), true);
  assert.equal(regras.entraNoSaldo('AT'), true);
  assert.equal(regras.entraNoSaldo('C'), true);
});

test('pcfiAtiva is false for CA and true for AI, AT, C, N', function () {
  assert.equal(regras.pcfiAtiva('CA'), false);
  assert.equal(regras.pcfiAtiva('AI'), true);
  assert.equal(regras.pcfiAtiva('AT'), true);
  assert.equal(regras.pcfiAtiva('C'), true);
  assert.equal(regras.pcfiAtiva('N'), true);
});

test('escolhaInspecao with one AI returns modo direto and that item', function () {
  var ai = { NUPCFI: 52, STATUSPCFI: 'AI' };
  assert.deepEqual(regras.escolhaInspecao([ai]), { modo: 'direto', itens: [ai] });
});

test('escolhaInspecao with two AI returns modo lista and both items', function () {
  var primeira = { NUPCFI: 10, STATUSPCFI: 'AI' };
  var segunda = { NUPCFI: 11, STATUSPCFI: 'AI' };
  assert.deepEqual(regras.escolhaInspecao([primeira, segunda]), {
    modo: 'lista',
    itens: [primeira, segunda]
  });
});

test('escolhaInspecao with zero returns modo nenhuma and an empty list', function () {
  assert.deepEqual(regras.escolhaInspecao([]), { modo: 'nenhuma', itens: [] });
});

test("divergenciaExigeObservacao('E', '') is true", function () {
  assert.equal(regras.divergenciaExigeObservacao('E', ''), true);
});

test("divergenciaExigeObservacao('Q', '') is true", function () {
  assert.equal(regras.divergenciaExigeObservacao('Q', ''), true);
});

test("divergenciaExigeObservacao('A', '') is true", function () {
  assert.equal(regras.divergenciaExigeObservacao('A', ''), true);
});

test("divergenciaExigeObservacao('N', '') is false", function () {
  assert.equal(regras.divergenciaExigeObservacao('N', ''), false);
});

test("divergenciaExigeObservacao('E', 'faltou medida') is false", function () {
  assert.equal(regras.divergenciaExigeObservacao('E', 'faltou medida'), false);
});

test('embalagemInicial() is NA', function () {
  assert.equal(regras.embalagemInicial(), 'NA');
});

test('rotuloItem with controle uses code em dash description and Controle', function () {
  assert.equal(
    regras.rotuloItem('100', 'Parafuso', 'Lote-1'),
    '100 — Parafuso | Controle: Lote-1'
  );
});

test('rotuloItem with empty controle has no Controle suffix', function () {
  assert.equal(regras.rotuloItem('100', 'Parafuso', ''), '100 — Parafuso');
});

test('payloadSemCamposDescartados removes discarded fields and keeps STATUSPCFI AI', function () {
  var saida = regras.payloadSemCamposDescartados({
    STATUSPCFI: 'AI',
    STATUSQUAL: 'Q',
    STATUSFISCAL: 'F',
    RESULTADOPCFI: 'X',
    OBSERVACAO: 'nota'
  });
  assert.equal(Object.prototype.hasOwnProperty.call(saida, 'STATUSQUAL'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(saida, 'STATUSFISCAL'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(saida, 'RESULTADOPCFI'), false);
  assert.equal(saida.STATUSPCFI, 'AI');
});

test('travaVigente(null, 1) is livre', function () {
  assert.equal(regras.travaVigente(null, 1), 'livre');
});

test('travaVigente same CODUSU is minha and other CODUSU is ocupada', function () {
  assert.equal(regras.travaVigente({ CODUSU: 7 }, '7'), 'minha');
  assert.equal(regras.travaVigente({ CODUSU: 7 }, 8), 'ocupada');
});

test('podeAbrirConferencia is true when a line of 16 has 10 received', function () {
  assert.equal(regras.podeAbrirConferencia([
    { qtdPedido: 16, recebidos: [{ qtd: 10, status: 'AI' }] }
  ]), true);
});

test('podeAbrirConferencia is false when the only line of 16 is already received', function () {
  assert.equal(regras.podeAbrirConferencia([
    { qtdPedido: 16, recebidos: [{ qtd: 16, status: 'AI' }] }
  ]), false);
});

test('podeAbrirConferencia is false when received quantity is already above the order', function () {
  assert.equal(regras.podeAbrirConferencia([
    { qtdPedido: 16, recebidos: [{ qtd: 20, status: 'C' }] }
  ]), false);
});

test('podeAbrirConferencia ignores cancelled quantity', function () {
  assert.equal(regras.podeAbrirConferencia([
    { qtdPedido: 16, recebidos: [{ qtd: 16, status: 'CA' }] }
  ]), true);
});

test('podeAbrirConferencia is false when the only line of 16 is covered by a concluded PCFI', function () {
  assert.equal(regras.podeAbrirConferencia([
    { qtdPedido: 16, recebidos: [{ qtd: 16, status: 'C' }] }
  ]), false);
});

test('podeAbrirConferencia is true when one line is covered by C and another has no receipt', function () {
  assert.equal(regras.podeAbrirConferencia([
    { qtdPedido: 16, recebidos: [{ qtd: 16, status: 'C' }] },
    { qtdPedido: 8, recebidos: [] }
  ]), true);
});

test('podeAbrirConferencia is true when one of two lines is still uncovered', function () {
  assert.equal(regras.podeAbrirConferencia([
    { qtdPedido: 16, recebidos: [{ qtd: 16, status: 'AI' }] },
    { qtdPedido: 4, recebidos: [{ qtd: 1, status: 'N' }] }
  ]), true);
});

test('combinaStatus with empty filter matches a concluded order', function () {
  assert.equal(regras.combinaStatus('', ['C']), true);
});

test('combinaStatus SEM matches an order with no PCFI', function () {
  assert.equal(regras.combinaStatus('SEM', []), true);
});

test('combinaStatus SEM rejects an order that has a concluded PCFI', function () {
  assert.equal(regras.combinaStatus('SEM', ['C']), false);
});

test('combinaStatus C matches an order that also has AI', function () {
  assert.equal(regras.combinaStatus('C', ['AI', 'C']), true);
});

test('combinaStatus AI does not match an order that is only C', function () {
  assert.equal(regras.combinaStatus('AI', ['C']), false);
});

test('combinaStatus LIBPARC matches only Liberada parcial', function () {
  assert.equal(regras.combinaStatus('LIBPARC', ['C'], 'Liberada parcial'), true);
  assert.equal(regras.combinaStatus('LIBPARC', ['C'], 'Liberada total'), false);
});

test('fraseRecebido compares 220 PC received with the order of 320 PC', function () {
  assert.equal(regras.fraseRecebido(220, 320, 'PC'), 'Recebido na conferência: 220 PC de 320 PC.');
});

test('fraseRecebido compares 10 UN received with the order of 16 UN', function () {
  assert.equal(regras.fraseRecebido(10, 16, 'UN'), 'Recebido na conferência: 10 UN de 16 UN.');
});

test('pendentePcfi is 0 when a line of 16 has 16 received in C', function () {
  assert.equal(regras.pendentePcfi([
    { qtdPedido: 16, recebidos: [{ qtd: 16, status: 'C' }] }
  ]), 0);
});

test('pendentePcfi is 16 when the received 16 are cancelled', function () {
  assert.equal(regras.pendentePcfi([
    { qtdPedido: 16, recebidos: [{ qtd: 16, status: 'CA' }] }
  ]), 16);
});

test('pendentePcfi is -4 when a line of 16 has 20 received in C', function () {
  assert.equal(regras.pendentePcfi([
    { qtdPedido: 16, recebidos: [{ qtd: 20, status: 'C' }] }
  ]), -4);
});

test('pendentePcfi sums lines of 16 with 10 received and 8 with none', function () {
  assert.equal(regras.pendentePcfi([
    { qtdPedido: 16, recebidos: [{ qtd: 10, status: 'AI' }] },
    { qtdPedido: 8, recebidos: [] }
  ]), 14);
});

test('itensAcimaDaOrdem returns the line when typed quantity alone exceeds the order', function () {
  var linha = { seq: 1, qtdPedido: 16, qtdDigitada: 20, recebidos: [] };
  assert.deepEqual(regras.itensAcimaDaOrdem([linha]), [linha]);
});

test('itensAcimaDaOrdem returns the line when saved plus typed quantity exceeds the order', function () {
  var acima = { seq: 1, qtdPedido: 16, qtdDigitada: 10, recebidos: [{ qtd: 10, status: 'AI' }] };
  assert.deepEqual(regras.itensAcimaDaOrdem([acima]), [acima]);
});

test('itensAcimaDaOrdem omits the line that stays within the order', function () {
  var dentro = { seq: 2, qtdPedido: 16, qtdDigitada: 6, recebidos: [{ qtd: 10, status: 'AI' }] };
  assert.deepEqual(regras.itensAcimaDaOrdem([dentro]), []);
});

test('podeCorrigirContagem is true only for AI and the user who counted', function () {
  assert.equal(regras.podeCorrigirContagem('AI', 15, '15'), true);
  assert.equal(regras.podeCorrigirContagem('AI', '15', 16), false);
  assert.equal(regras.podeCorrigirContagem('AI', '', 15), false);
  ['C', 'AT', 'N', 'CA', ''].forEach(function (status) {
    assert.equal(regras.podeCorrigirContagem(status, 15, 15), false);
  });
});

test('proximaContagem starts at 1 and then increments', function () {
  assert.equal(regras.proximaContagem(0), 1);
  assert.equal(regras.proximaContagem(null), 1);
  assert.equal(regras.proximaContagem(4), 5);
});

test('linhasContagemAnterior copies every counted line, including an unchanged quantity', function () {
  var linhas = regras.linhasContagemAnterior([
    { SEQPCFIITEM: 1, NUNOTA: 391222, SEQUENCIA: 1, CODPROD: 10, CONTROLE: '', QTDRECEBIDA: 10 },
    { SEQPCFIITEM: 2, NUNOTA: 391222, SEQUENCIA: 2, CODPROD: 11, CONTROLE: 'L1', QTDRECEBIDA: 4 }
  ], { NUPCFI: 62, CODUSUQTDE: 15, DHCONCQTDE: '2026-12-02T13:40:00' }, 3);
  assert.equal(linhas.length, 2);
  assert.equal(linhas[0].NUCONTAGEM, 3);
  assert.equal(linhas[1].NUCONTAGEM, 3);
  assert.equal(linhas[0].QTDRECEBIDA, 10);
  assert.equal(linhas[0].CONTROLE, '');
  assert.equal(linhas[0].CODUSU, 15);
  assert.equal(linhas[0].DHCONT, '2026-12-02T13:40:00');
  assert.equal(linhas[1].SEQUENCIA, 2);
  assert.equal(linhas[1].SEQITEMOC, 2);
  assert.equal(linhas[1].CONTROLE, 'L1');
});

test('fotoExigida is true only for received items with divergence E or A', function () {
  assert.equal(regras.fotoExigida('E', 2), true);
  assert.equal(regras.fotoExigida('A', 1), true);
  assert.equal(regras.fotoExigida('Q', 2), false);
  assert.equal(regras.fotoExigida('N', 2), false);
  assert.equal(regras.fotoExigida('E', 0), false);
});

test('podeAdicionarFoto allows one conference photo and up to ten inspection photos', function () {
  assert.equal(regras.podeAdicionarFoto('QTDE', 0), true);
  assert.equal(regras.podeAdicionarFoto('QTDE', 1), false);
  assert.equal(regras.podeAdicionarFoto('QUAL', 9), true);
  assert.equal(regras.podeAdicionarFoto('QUAL', 10), false);
});

test('descricaoAnexo marks conference and inspection attachments', function () {
  assert.equal(regras.descricaoAnexo('QTDE'), 'Foto PCFI C');
  assert.equal(regras.descricaoAnexo('QUAL'), 'Foto PCFI I');
});

test('fotosDepoisDaDivergencia keeps photos for E and A and clears the others', function () {
  assert.deepEqual(regras.fotosDepoisDaDivergencia('E', ['a']), ['a']);
  assert.deepEqual(regras.fotosDepoisDaDivergencia('A', ['a', 'b']), ['a', 'b']);
  assert.deepEqual(regras.fotosDepoisDaDivergencia('N', ['a']), []);
  assert.deepEqual(regras.fotosDepoisDaDivergencia('Q', ['a']), []);
});

test('itensAcimaDaOrdem returns an empty list when no line exceeds the order', function () {
  assert.deepEqual(regras.itensAcimaDaOrdem([
    { seq: 1, qtdPedido: 16, qtdDigitada: 6, recebidos: [{ qtd: 10, status: 'AI' }] },
    { seq: 2, qtdPedido: 8, qtdDigitada: 8, recebidos: [] }
  ]), []);
});
