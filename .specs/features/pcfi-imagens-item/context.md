# Imagens do item da PCFI — Context

**Gathered:** 2026-12-02
**Spec:** `.specs/features/pcfi-imagens-item/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Fotos do item da PCFI, nas etapas de conferência e inspeção, guardadas numa tabela filha e carregadas pelo Anexo do Sistema mais a ação agendada já existente. A tela de aprovação técnica que consome essas fotos fica fora.

---

## Implementation Decisions

### Quando a inspeção fotografa

- Só divergência `E` (especificação) ou `A` (ambas), com quantidade recebida maior que zero.
- Pelo menos uma foto para concluir esses itens.
- `Q` e `N` não mostram captura.
- Se a divergência sair de `E`/`A` antes do salvamento, as fotos ainda não enviadas daquele item são descartadas.

### Onde a foto fica

- Tabela nova, filha do item (`NUPCFI` + `SEQUENCIA`). Não reaproveita `AD_PCFIITE` e não gruda no produto.
- As duas etapas convivem. A coluna de etapa é o filtro, nativo da grade.
- Conferência: uma foto, a nova substitui a anterior.
- Inspeção: uma linha por foto, até 10.
- `AD_PCFIITE.IMAGEM` pode ser destruído. Não há migração.

### Quem vê

- O dashboard captura. A grade do item na tela da PCFI consulta, sem incluir e sem apagar.
- A rotina de aprovação técnica será outra spec. Ela lerá esta tabela.

### Como o arquivo chega

- O JavaScript continua enviando o binário pelo Anexo do Sistema.
- A ação `AcoesAgendadas.PCFI.SincronizaImagemPcfiAgendada`, no projeto GET_LINK, é refeita para inserir a linha na tabela nova.
- O evento `AtualizaImagemItemPcfi` não é o caminho e não pode gravar imagem.

### Agent's Discretion

- Nome físico `AD_PCFIIMG` e códigos `C` / `I`.
- A etapa viaja na descrição do anexo (`Foto PCFI C`, `Foto PCFI I`).
- Anexo de conferência superado fica com descrição `Foto PCFI C substituída`, para a ação não reprocessar.
- Chave de idempotência: `NUATTACH`.

### Declined / Undiscussed Gray Areas → Assumptions

Nenhuma área do grooming ficou em aberto. Teto de bytes, permissão nova e retenção estão na tabela de assumptions da spec como N/A.

---

## Specific References

- Classe vigente: `C:\projetos\GET_LINK\src\AcoesAgendadas\PCFI\SincronizaImagemPcfiAgendada.java`.
- Cópia no dashboard: `link/java/SincronizaImagemPcfiAgendada.java`.
- Envio atual: `anexarFotoItem` em `link/javascript/script.js`, descrição fixa `Foto PCFI`, entidade `AD_PCFIITE`.
- A inspeção hoje salva o item e não chama `anexarFotoItem`.

---

## Deferred Ideas

- Tela de aprovação técnica que mostra as fotos para aprovar ou negar o item.
- Apagar ou trocar foto depois que a ação já gravou a linha.
- Galeria das fotos já salvas dentro do dashboard.
