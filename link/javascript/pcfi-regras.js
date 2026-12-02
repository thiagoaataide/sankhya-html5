(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.PcfiRegras = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var CAMPOS_DESCARTADOS = {
    STATUSQUAL: true,
    STATUSFISCAL: true,
    RESULTADOPCFI: true
  };

  function statusAposInspecao(itens) {
    var i, item;
    for (i = 0; i < itens.length; i++) {
      item = itens[i];
      if (Number(item.QTDRECEBIDA) > 0 && item.DIVERGENCIA !== 'N') return 'AT';
    }
    return 'C';
  }

  function statusItem(divergencia) {
    return divergencia === 'N' ? 'L' : 'P';
  }

  function gravaStatusItem(qtdRecebida) {
    return Number(qtdRecebida) > 0;
  }

  function pendenteLinha(qtdPedido, qtdPcfi) {
    return Number(qtdPedido) - Number(qtdPcfi);
  }

  function entraNoSaldo(statusPcfi) {
    return statusPcfi !== 'CA';
  }

  function pcfiAtiva(statusPcfi) {
    return statusPcfi !== 'CA';
  }

  function escolhaInspecao(pcfisAi) {
    var lista = pcfisAi || [];
    if (!lista.length) return { modo: 'nenhuma', itens: [] };
    if (lista.length === 1) return { modo: 'direto', itens: lista.slice() };
    return { modo: 'lista', itens: lista.slice() };
  }

  function divergenciaExigeObservacao(divergencia, observacao) {
    var texto = observacao == null ? '' : String(observacao).trim();
    return divergencia !== 'N' && texto === '';
  }

  function embalagemInicial() {
    return 'NA';
  }

  function rotuloItem(codigo, descricao, controle) {
    var base = codigo + ' — ' + descricao;
    var valor = controle == null ? '' : String(controle).trim();
    if (!valor) return base;
    return base + ' | Controle: ' + valor;
  }

  function payloadSemCamposDescartados(campos) {
    var saida = {};
    var chave;
    for (chave in campos) {
      if (Object.prototype.hasOwnProperty.call(campos, chave) && !CAMPOS_DESCARTADOS[chave]) {
        saida[chave] = campos[chave];
      }
    }
    return saida;
  }

  function travaVigente(trava, codUsu) {
    if (trava == null) return 'livre';
    if (String(trava.CODUSU) === String(codUsu)) return 'minha';
    return 'ocupada';
  }

  function somaNaoCancelada(recebidos) {
    var total = 0;
    var i, item;
    recebidos = recebidos || [];
    for (i = 0; i < recebidos.length; i++) {
      item = recebidos[i];
      if (item && item.status !== 'CA') total += Number(item.qtd) || 0;
    }
    return total;
  }

  function podeAbrirConferencia(linhas) {
    var i, linha;
    if (!linhas || !linhas.length) return false;
    for (i = 0; i < linhas.length; i++) {
      linha = linhas[i];
      if (pendenteLinha(linha.qtdPedido, somaNaoCancelada(linha.recebidos)) > 0) return true;
    }
    return false;
  }

  function combinaStatus(filtro, statuses, entrada) {
    var i;
    if (!filtro) return true;
    if (filtro === 'LIBPARC') return entrada === 'Liberada parcial';
    statuses = statuses || [];
    if (filtro === 'SEM') return statuses.length === 0;
    for (i = 0; i < statuses.length; i++) {
      if (statuses[i] === filtro) return true;
    }
    return false;
  }

  function fraseRecebido(qtdRecebida, qtdPedido, unidade) {
    return 'Recebido na conferência: ' + qtdRecebida + ' ' + unidade + ' de ' + qtdPedido + ' ' + unidade + '.';
  }

  function pendentePcfi(linhas) {
    var total = 0;
    var i, linha;
    linhas = linhas || [];
    for (i = 0; i < linhas.length; i++) {
      linha = linhas[i];
      total += pendenteLinha(linha.qtdPedido, somaNaoCancelada(linha.recebidos));
    }
    return total;
  }

  function itensAcimaDaOrdem(linhas) {
    var acima = [];
    var i, linha, soma;
    linhas = linhas || [];
    for (i = 0; i < linhas.length; i++) {
      linha = linhas[i];
      soma = somaNaoCancelada(linha.recebidos) + (Number(linha.qtdDigitada) || 0);
      if (soma > Number(linha.qtdPedido)) acima.push(linha);
    }
    return acima;
  }

  function mesmoUsuario(usuarioLogado, usuarioContagem) {
    var logado = parseInt(usuarioLogado, 10);
    var contagem = parseInt(usuarioContagem, 10);
    if (isNaN(logado) || isNaN(contagem)) return false;
    return logado === contagem;
  }

  function podeCorrigirContagem(status, usuarioLogado, usuarioContagem) {
    return String(status || '').trim() === 'AI' && mesmoUsuario(usuarioLogado, usuarioContagem);
  }

  function proximaContagem(maior) {
    var numero = parseInt(maior, 10);
    if (isNaN(numero) || numero < 1) return 1;
    return numero + 1;
  }

  function fotoExigida(divergencia, qtdRecebida) {
    return Number(qtdRecebida) > 0 && (divergencia === 'E' || divergencia === 'A');
  }

  function podeAdicionarFoto(etapa, quantidade) {
    var qtd = Number(quantidade) || 0;
    if (etapa === 'QTDE') return qtd < 1;
    if (etapa === 'QUAL') return qtd < 10;
    return false;
  }

  function descricaoAnexo(etapa) {
    if (etapa === 'QTDE') return 'Foto PCFI C';
    if (etapa === 'QUAL') return 'Foto PCFI I';
    return '';
  }

  function fotosDepoisDaDivergencia(divergencia, fotos) {
    var lista = fotos || [];
    if (divergencia === 'E' || divergencia === 'A') return lista.slice();
    return [];
  }

  function linhasContagemAnterior(itens, cabecalho, nuContagem) {
    var pcfi = cabecalho || {};
    return (itens || []).map(function (item) {
      var controle = item.CONTROLE == null ? '' : String(item.CONTROLE);
      return {
        NUCONTAGEM: nuContagem,
        NUPCFI: pcfi.NUPCFI,
        SEQUENCIA: item.SEQPCFIITEM,
        NUNOTAOC: item.NUNOTA != null ? item.NUNOTA : pcfi.NUNOTAOC,
        SEQITEMOC: item.SEQUENCIA,
        CODPROD: item.CODPROD,
        CONTROLE: controle,
        QTDRECEBIDA: Number(item.QTDRECEBIDA),
        CODUSU: pcfi.CODUSUQTDE,
        DHCONT: pcfi.DHCONCQTDE
      };
    });
  }

  return {
    statusAposInspecao: statusAposInspecao,
    statusItem: statusItem,
    gravaStatusItem: gravaStatusItem,
    pendenteLinha: pendenteLinha,
    entraNoSaldo: entraNoSaldo,
    pcfiAtiva: pcfiAtiva,
    escolhaInspecao: escolhaInspecao,
    divergenciaExigeObservacao: divergenciaExigeObservacao,
    embalagemInicial: embalagemInicial,
    rotuloItem: rotuloItem,
    payloadSemCamposDescartados: payloadSemCamposDescartados,
    travaVigente: travaVigente,
    podeAbrirConferencia: podeAbrirConferencia,
    combinaStatus: combinaStatus,
    fraseRecebido: fraseRecebido,
    pendentePcfi: pendentePcfi,
    itensAcimaDaOrdem: itensAcimaDaOrdem,
    podeCorrigirContagem: podeCorrigirContagem,
    proximaContagem: proximaContagem,
    linhasContagemAnterior: linhasContagemAnterior,
    fotoExigida: fotoExigida,
    podeAdicionarFoto: podeAdicionarFoto,
    descricaoAnexo: descricaoAnexo,
    fotosDepoisDaDivergencia: fotosDepoisDaDivergencia
  };
}));
