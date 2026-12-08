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

  function dataHoraSankhya(valor) {
    var texto = String(valor == null ? '' : valor).trim();
    if (!texto) return '';
    var iso = texto.indexOf('T') >= 0 ? texto : texto.replace(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:\.(\d+))?$/, function (_, dia, hora, frac) {
      return dia + 'T' + hora + '.' + ((frac || '') + '000').slice(0, 3);
    });
    if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(iso)) iso += 'Z';
    var data = new Date(iso);
    if (isNaN(data.getTime())) return '';
    return data.toISOString();
  }

  function diaCalendario(valor) {
    var texto = String(valor == null ? '' : valor).trim();
    if (!texto) return '';
    var br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (br) return br[3] + '-' + br[2] + '-' + br[1];
    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;
    var data = new Date(texto);
    if (!isNaN(data.getTime())) {
      return data.getFullYear() + '-' + ('0' + (data.getMonth() + 1)).slice(-2) + '-' + ('0' + data.getDate()).slice(-2);
    }
    var iso = texto.match(/^(\d{4}-\d{2}-\d{2})/);
    return iso ? iso[1] : '';
  }

  function textoOcorrencia(valor) {
    var texto = String(valor == null ? '' : valor).trim();
    return texto.length > 400 ? texto.slice(0, 400) : texto;
  }

  function linhaOcorrencia(tipo, seq, codprod, divergencia, texto, dh) {
    return {
      TIPO: tipo,
      SEQITEMOC: seq,
      CODPROD: codprod == null || codprod === '' ? null : codprod,
      DIVERGENCIA: divergencia || null,
      TEXTO: texto == null || texto === '' ? null : textoOcorrencia(texto),
      DHOCOR: dh
    };
  }

  function ocorrenciasDaQuantidade(pedido, itens, dhPrimeira, negativa) {
    var ordem = pedido || {};
    var lista = itens || [];
    var dh = String(dhPrimeira == null ? '' : dhPrimeira);
    var saida = [];
    var diaPrevisto = diaCalendario(ordem.DTPREVENT);
    var diaConferencia = diaCalendario(dh);
    if (diaPrevisto && diaConferencia && diaConferencia > diaPrevisto) {
      saida.push(linhaOcorrencia('A', 0, null, null, null, dh));
    }
    lista.forEach(function (item) {
      if (item.SEQUENCIA == null || item.SEQUENCIA === '') return;
      if (Number(item.QTDRECEBIDA) < Number(item.QTDPENDENTE)) {
        saida.push(linhaOcorrencia('B', Number(item.SEQUENCIA), item.CODPROD, null, null, dh));
      }
    });
    if (negativa) {
      saida.push(linhaOcorrencia('N', 0, null, null, negativa.motivo, dh));
    }
    return saida;
  }

  function ocorrenciasDaQualidade(itens, resultado, motivo, dh) {
    var lista = itens || [];
    var quando = String(dh == null ? '' : dh);
    var saida = [];
    lista.forEach(function (item) {
      if (!(Number(item.QTDRECEBIDA) > 0) || item.SEQUENCIA == null || item.SEQUENCIA === '') return;
      if (item.DIVERGENCIA === 'E' || item.DIVERGENCIA === 'Q' || item.DIVERGENCIA === 'A') {
        saida.push(linhaOcorrencia('D', Number(item.SEQUENCIA), item.CODPROD, item.DIVERGENCIA, null, quando));
      }
      if (item.IMPROPRIO === 'S') {
        saida.push(linhaOcorrencia('I', Number(item.SEQUENCIA), item.CODPROD, null, null, quando));
      }
      if (item.EMBALAGEM === 'A') {
        saida.push(linhaOcorrencia('E', Number(item.SEQUENCIA), item.CODPROD, null, null, quando));
      }
    });
    if (resultado === 'N') {
      saida.push(linhaOcorrencia('N', 0, null, null, motivo, quando));
    }
    return saida;
  }

  function parciaisDepoisDaCorrecao(existentes, itens) {
    var porItem = {};
    (existentes || []).forEach(function (ocorrencia) {
      if (ocorrencia.TIPO === 'B') porItem[String(ocorrencia.SEQITEMOC)] = ocorrencia;
    });
    var criar = [];
    var remover = [];
    (itens || []).forEach(function (item) {
      if (item.SEQUENCIA == null || item.SEQUENCIA === '') return;
      var seq = Number(item.SEQUENCIA);
      var curto = Number(item.QTDRECEBIDA) < Number(item.QTDPENDENTE);
      var atual = porItem[String(seq)];
      if (curto && !atual) {
        criar.push(linhaOcorrencia('B', seq, item.CODPROD, null, null, null));
      }
      if (!curto && atual && atual.NUOCORRENCIA != null && atual.NUOCORRENCIA !== '') {
        remover.push(atual.NUOCORRENCIA);
      }
    });
    return { criar: criar, remover: remover };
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
    ocorrenciasDaQuantidade: ocorrenciasDaQuantidade,
    ocorrenciasDaQualidade: ocorrenciasDaQualidade,
    parciaisDepoisDaCorrecao: parciaisDepoisDaCorrecao,
    dataHoraSankhya: dataHoraSankhya,
    fotoExigida: fotoExigida,
    podeAdicionarFoto: podeAdicionarFoto,
    descricaoAnexo: descricaoAnexo,
    fotosDepoisDaDivergencia: fotosDepoisDaDivergencia
  };
}));
