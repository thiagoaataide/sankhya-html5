# Dashboard PCFI — conferência de pedidos de compra

Componente HTML5 para Sankhya Om 4.35, preparado para banco SQL Server e para os metadados PCFI fornecidos em 15/07/2026.

## Fluxo implementado

1. A primeira visão lista somente pedidos de compra (`TGFCAB.TIPMOV = 'O'`) que possuam itens pendentes (`TGFITE.PENDENTE = 'S'`).
2. Um duplo clique abre a conferência na segunda visão, dentro do mesmo JSP. Os dados permanecem em memória até o salvamento.
3. A configuração ativa é localizada em `AD_PCFICFG` pelo Centro de Resultado e, quando preenchido, pelo Tipo de Operação.
4. Com `QUALPELCONF = 'S'`, o conferente informa quantidade e todos os campos qualitativos de `AD_PCFIITE`.
5. Marcar **Matéria-prima** abre os campos de `AD_PCFILOT`. Todos são obrigatórios e a soma dos lotes deve ser igual à quantidade recebida.
6. Marcar **Patrimônio** abre os campos de `AD_PCFIPAT`. É obrigatório informar um número por unidade recebida.
7. O número da nota fiscal é obrigatório.

## Persistência

O JavaScript expõe `window.saveRecords()` como wrapper do serviço `CRUDServiceProvider.saveRecord`, seguindo o mesmo contrato do componente HTML5 de referência, e salva nesta ordem:

1. `AD_PCFI`, capturando o `NUPCFI` automático retornado;
2. cada `AD_PCFIITE`, capturando sua `SEQUENCIA` automática;
3. `AD_PCFILOT` e `AD_PCFIPAT`, usando `foreignKey` com as chaves do item.

A conferência não abre a etapa fiscal. Quantidade gravada segue para
`STATUSPCFI = 'Q'`. Na qualidade, divergência do item grava `STATUSPCFI = 'A'`
(Aguardando Aprovação Técnica). Sem divergência, ou depois de **Aprovar e concluir**,
grava `STATUSPCFI = 'C'` e sinaliza o fiscal com `STATUSFISCAL = 'P'`.
Aprovado com ressalva não existe. **Negar PCFI** exige motivo, vale para a PCFI
inteira e grava `STATUSPCFI = 'N'`, que permanece negado. O histórico dessas
passagens fica em `AD_PCFI.OBSERVACAO`, depois do marcador `[[PCFI]]`.

## Foto do item

Na conferência de quantidade, cada item envia uma foto. Na inspeção, um item com
divergência de especificação ou ambas envia até dez fotos. O arquivo segue como
Anexo do Sistema de `AD_PCFIITE`, com a chave `NUPCFI_SEQUENCIA_AD_PCFIITE` e a
descrição `Foto PCFI C` ou `Foto PCFI I`. A ação agendada
`AcoesAgendadas.PCFI.SincronizaImagemPcfiAgendada` lê o arquivo no repositório
de anexos e grava uma linha em `AD_PCFIIMG`, com a imagem e a etapa.

As chaves automáticas são extraídas de `responseBody.entities.entity`. O serviço é chamado mais de uma vez e não forma uma transação única entre cabeçalho e filhos. Se houver falha após a criação do cabeçalho, consulte o PCFI informado na mensagem antes de repetir o lançamento.

## Filtros

Os filtros de empresa, período, fornecedor e número único ficam na própria tela.
O gadget não declara parâmetros de prompt. A grade carrega só as ordens do CR
do usuário logado e, quando a configuração tem TOP, somente essa TOP.

Pedidos sem configuração ativa em `AD_PCFICFG` para o usuário não são apresentados.

## Implantação

1. Importe primeiro o `metadata.xml` fornecido e confirme a criação das seis entidades adicionais.
2. Em **Administração > Gadgets**, crie ou edite o gadget.
3. Cole o conteúdo de `tdb_dashboard.xml` na configuração XML.
4. Faça o upload de `pcfi_dashboard.zip` em **Upload Pacote HTML**.
5. Configure o ponto de entrada como `pcfi.jsp`.
6. Limpe o cache com `Ctrl+Shift+R` após substituir o pacote.

## Arquivos do pacote

- `pcfi.jsp`: estrutura das duas visões, containers de dados e identificação do usuário autenticado por `${CODUSU_LOG}`;
- `dados.jsp`: consultas `snk:query` em `MGEDS`;
- `javascript/script.js`: memória, validações e persistência;
- `css/style.css`: apresentação responsiva;
- `erro.jsp`: diagnóstico de falhas JSP/SQL;
- `tdb_dashboard.xml`: parâmetros e definição do componente.

Os recursos usam `${BASE_FOLDER}` nas pastas `css/` e `javascript/`, conforme o padrão de componente HTML5.

## Homologação recomendada

- OC com configuração inexistente ou inativa;
- conferência somente quantitativa;
- qualidade habilitada sem matéria-prima/patrimônio;
- matéria-prima com mais de um lote;
- patrimônio com quantidade inteira maior que um;
- entrega parcial;
- falha simulada ao salvar um filho, verificando a reconciliação do cabeçalho já criado.

### Sincronização assíncrona da imagem

O anexo pode ser criado antes de o arquivo físico estar disponível. A ação
agendada deixa o anexo para a próxima execução quando o arquivo ainda não existe
e não bloqueia a PCFI por isso.

O processamento é feito pela ação agendada
`AcoesAgendadas.PCFI.SincronizaImagemPcfiAgendada`, em lote de até 50 registros.
Cada anexo gera uma linha em `AD_PCFIIMG`. Um anexo já copiado, identificado por
`NUATTACH`, não é inserido de novo. O evento `AtualizaImagemItemPcfi` não grava
imagem e não precisa ser cadastrado.
