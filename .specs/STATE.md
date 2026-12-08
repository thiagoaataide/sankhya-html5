# Estado do projeto

## Decisions

- A sincronização da foto será feita por Anexo do Sistema → evento Java →
  `AD_PCFIITE.IMAGEM`. **Status:** superseded by AD-001
- O evento não deve bloquear a PCFI por indisponibilidade momentânea do arquivo.
  **Status:** superseded by AD-001
- O HTML5 usará `CRUDServiceProvider.saveRecord` para reacionar o evento de
  `AnexoSistema`, sem criar um SP customizado. **Status:** superseded by AD-001
- O campo neutro utilizado para reacionar o evento será `DESCRICAO`, preservando
  o valor `Foto PCFI`. **Status:** superseded by AD-001

### AD-001
- **Decision**: A foto da PCFI entra como Anexo do Sistema em `AD_PCFIITE` e a ação agendada `AcoesAgendadas.PCFI.SincronizaImagemPcfiAgendada` copia o binário para `AD_PCFIIMG`, uma linha por anexo, com a etapa. `AD_PCFIITE.IMAGEM` deixa de existir. O evento `AtualizaImagemItemPcfi` não grava imagem.
- **Reason**: Um campo único não guarda várias fotos de inspeção, e o ambiente ainda é de teste.
- **Trade-off**: A grade do item só mostra a foto depois que a ação roda. Anexos antigos com descrição `Foto PCFI`, sem etapa, não são migrados.
- **Scope**: Dashboard PCFI em `link/` e a ação em `C:\projetos\GET_LINK`.
- **Date**: 2026-12-02
- **Status**: active

### AD-002
- **Decision**: As ocorrências da PCFI nascem no gadget, depois do `saveRecord` da etapa, na instância `AD_PCFIOCO`. Não há evento Java nesta entrega. A negativa do recebimento usa a mesma letra `N` da negativa da qualidade e grava `STATUSPCFI = N`.
- **Reason**: A tela já decide o desvio. Um evento Java só passaria a valer se a ocorrência precisar da mesma transação da PCFI.
- **Trade-off**: Se a ocorrência falhar, a PCFI permanece. A correção concilia de novo a entrega parcial e não recria o atraso.
- **Scope**: `link/` e `.specs/features/pcfi-ocorrencias/`.
- **Date**: 2026-12-02
- **Status**: active
- A Apuração de Faturas segue no gadget HTML5 mais rotinas Java em
  `C:\projetos\GET_FACILITA` (`Acoes.apuracao`), chamadas por
  `ActionButtonsSP.executeJava`. O add-on
  `facilita-apuracao-fatura-addon` e a fachada `ApuracaoDashboardSP` ficam
  descontinuados por ora. A memória vigente está em
  `.specs/features/facilita-apuracao-faturas/memory.md`.
- Botões: `77` valor e vencimento, `78` tarefa pendente, `79` confirmar ou
  solicitar nova auditoria. A gravação é JAPE em `bhApuracao`.
- A lateral do gadget não repete a grade. Ordem: ações, valor e vencimento,
  anexo, acesso à operadora. Erro de rotina abre aviso, sem o prefixo
  "Regra Personalizada".
- Diferença visual em relação à tela legada é aceitável. A validação é manual
  no Sankhya Om.
- Apuração de Faturas (A9, 2026-10-19): o gadget deve permitir gravar **valor
  0,00** no botão 77. Zero não é “campo vazio”; confirmação (79) aceita
  `VALOR = 0` no banco. Detalhes em `memory.md` § editar valor e vencimento.
- Apuração de Faturas (A25, 2026-12-04): o valor aceita **negativo** (`-50,00`).
  O gadget e `AtualizarValorVencimento` gravam o sinal. Confirmação (79) trata
  negativo como valor preenchido; só nulo recusa.

## Handoff

Ocorrências da PCFI implementadas no gadget em 2026-12-02. T1–T8 feitas no código. UAT no Om pendente. Fonte: `.specs/features/pcfi-ocorrencias/tasks.md`. Evoluir para evento Java ficou adiado.

Dashboard `facilita/apuracao-faturas` com rotinas em GET_FACILITA.
Botões 77, 78 e 79 ligados. Painel lateral reordenado em 2026-10-01.
Fonte vigente: `.specs/features/facilita-apuracao-faturas/memory.md`.
Ajustes A1–A6: UAT validado no Om (2026-10-19). **A9–A13** implementados (UAT
pendente, incl. modal **Dados anexo** / `anexos_payload.jsp`). **A7** iframe
pendente.
