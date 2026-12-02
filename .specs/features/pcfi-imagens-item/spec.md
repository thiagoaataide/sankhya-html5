# Imagens do item da PCFI

## Problem Statement

A conferência grava uma única foto em `AD_PCFIITE.IMAGEM`. A inspeção não captura foto, e uma divergência de especificação não tem como registrar várias imagens. O campo único também impede a ação agendada de copiar um segundo arquivo: se o BLOB já está preenchido, o item é ignorado.

## Goals

- [ ] O item da PCFI passa a ter uma tabela de imagens, com uma ou mais fotos e a etapa em que cada uma foi tirada.
- [ ] Na inspeção, item com divergência de especificação ou ambas exige ao menos uma foto e aceita até dez.
- [ ] A conferência continua com uma foto, substituível, sem mudar quantidade, lote, patrimônio nem status.
- [ ] O Anexo do Sistema continua carregando o binário, e a ação agendada existente passa a alimentar a tabela nova.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Tela nova de aprovação técnica | Outra rotina. Esta entrega só deixa a foto ligada ao item e à etapa, filtrável. |
| Galeria, no dashboard, das fotos já salvas | A consulta é a grade do item na tela da PCFI. O dashboard só captura o que ainda não foi enviado. |
| Apagar foto depois de salva | A grade é consulta. Remover só vale para foto ainda não enviada. |
| Foto no cadastro do produto (`TGFPRO`) | A imagem gruda no item da PCFI, não no produto. |
| Migrar o BLOB antigo | Ambiente de teste. `AD_PCFIITE.IMAGEM` é removido, sem cópia. |
| Novo Service Provider | O envio continua em `AnexoSistemaSP.salvar`. |
| Correção de contagem | `gravarCorrecao` não envia foto hoje e permanece assim. |
| Teto de tamanho em bytes | Vale o limite que o Anexo do Sistema já aplica. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Foto de inspeção só em divergência `E` ou `A`, com quantidade recebida maior que zero | Obrigatória para concluir; `Q` e `N` não capturam | Q1 | y |
| Voltar a divergência para `Q` ou `N` antes de salvar | Descarta as fotos ainda não enviadas daquele item | Q1 | y |
| Uma tabela nova para conferência e inspeção | `AD_PCFIIMG`, filha de `AD_PCFIITE` | Q5 e Q7 | y |
| Conferência | Uma foto; a nova substitui a anterior | Q5 e Q8 | y |
| Inspeção | Várias fotos, até 10; cada captura entra na lista | Q8 e Q11 | y |
| Campo `AD_PCFIITE.IMAGEM` | Removido, sem migração | Q3 | y |
| Grade na tela da PCFI | Somente leitura, filtro nativo pela etapa | Q8 e Q9 | y |
| Aprovação técnica | Fora desta spec | Q6 | y |
| Transporte do arquivo | Anexo do Sistema; a ação agendada grava a tabela | Pedido de 2026-12-02 | y |
| Descrição do anexo | `Foto PCFI C` ou `Foto PCFI I` | A ação roda depois e precisa saber a etapa | y |
| Anexo antigo `Foto PCFI`, sem letra | Ignorado | Não dá para saber a etapa, e o campo antigo some | y |
| Falha ao enviar foto obrigatória da inspeção | O status da PCFI não avança | O item já existe; dá para enviar a foto antes de concluir | y |
| Falha ao enviar foto da conferência | Mantém a ordem atual: cabeçalho e item já podem ter sido gravados | Não há chave do item antes do insert | y |
| Permissão nova, prazo de retenção, teto de bytes | N/A | Quem já conclui a etapa anexa; a foto vive com o item; o tamanho segue o anexo | y |

**Open questions:** none.

---

## User Stories

### P1: Tabela de imagens do item ⭐ MVP

**User Story**: As a conferente or inspetor, I want each PCFI item to keep its photos by stage so that specification differences can be seen later on the item screen.

**Why P1**: Sem a tabela, várias fotos não têm onde ficar, e o campo antigo será removido.

**Acceptance Criteria**:

1. WHEN the dictionary is imported THEN the system SHALL provide `AD_PCFIIMG` with primary key `NUPCFI`, `SEQUENCIA` and `SEQIMAGEM`, child of `AD_PCFIITE`.
2. WHEN a row is stored THEN the system SHALL keep `ETAPA` as `C` (Conferência) or `I` (Inspeção), the image blob, and `NUATTACH` of the source attachment.
3. WHEN the item screen opens the image detail THEN the system SHALL show the rows as read-only and SHALL allow the native filter on `ETAPA`.
4. WHEN the dictionary change is applied THEN the system SHALL remove `AD_PCFIITE.IMAGEM`.
5. WHEN an attachment description is `Foto PCFI` without a stage letter THEN the scheduled action SHALL NOT create a row.

**Independent Test**: Import the instance, open a PCFI item, and filter the image grid by Conferência and Inspeção. The old image field is gone.

---

### P1: Captura na conferência e na inspeção ⭐ MVP

**User Story**: As an inspector, I want to attach several photos or take them with the camera when the item diverges in specification so that the approver can see the problem later.

**Why P1**: É o pedido funcional. A conferência não pode perder a foto única que já tem.

**Acceptance Criteria**:

1. WHEN the stage is conference and the user captures or attaches a photo THEN the system SHALL keep only one unsent photo for that item, replacing the previous unsent photo.
2. WHEN the stage is inspection and the divergence is `E` or `A` and received quantity is greater than zero THEN the system SHALL show camera and file attachment and SHALL accept up to 10 unsent photos, each new one added to the list.
3. WHEN the user selects more than one file THEN the system SHALL add each file until the item reaches 10.
4. WHEN the 11th photo is requested THEN the system SHALL refuse it and SHALL tell the user to remove one.
5. WHEN the divergence is `Q` or `N`, or received quantity is zero THEN the system SHALL NOT show photo capture for that item.
6. WHEN the divergence leaves `E` or `A` before save THEN the system SHALL discard that item's unsent photos.
7. WHEN inspection is concluded and a received item with divergence `E` or `A` has no unsent photo THEN the system SHALL block conclusion and SHALL name the item.
8. WHEN the user removes an unsent photo THEN the system SHALL drop only that photo.

**Independent Test**: On inspection, set divergence to Especificação, add photos by camera and by file up to 10, fail the 11th, switch to Nenhuma and confirm the list is cleared. On conference, a second capture replaces the first.

---

### P1: Anexo e ação agendada ⭐ MVP

**User Story**: As the operator, I want the existing attachment flow and scheduled action to fill the new table so that the screen shows the binary without a new service.

**Why P1**: O binário já sai do browser pelo Anexo do Sistema. A ação `SincronizaImagemPcfiAgendada` é o carregamento para a tela e precisa ser refeita, não substituída por outro mecanismo.

**Acceptance Criteria**:

1. WHEN a conference photo is saved THEN the system SHALL send it with `AnexoSistemaSP.salvar` on `AD_PCFIITE`, description `Foto PCFI C`, and the item key `NUPCFI_SEQUENCIA`.
2. WHEN inspection photos are saved THEN the system SHALL send each unsent photo the same way, with description `Foto PCFI I`, before the PCFI status changes.
3. WHEN an inspection attachment fails THEN the system SHALL keep the PCFI in inspection and SHALL show the failure.
4. WHEN `AcoesAgendadas.PCFI.SincronizaImagemPcfiAgendada` finds an attachment with a stage description, a readable file, and no `AD_PCFIIMG` row for that `NUATTACH` THEN the action SHALL insert one row with the file bytes, the stage, the item key and that `NUATTACH`.
5. WHEN the same `NUATTACH` already has a row THEN the action SHALL NOT insert another row.
6. WHEN the file is not on disk yet THEN the action SHALL skip that attachment without throwing and SHALL try again on a later run.
7. WHEN a conference attachment has a greater `NUATTACH` than the conference row of that item THEN the action SHALL replace that conference row. WHEN it is lower THEN the action SHALL mark the attachment description as `Foto PCFI C substituída` and SHALL NOT create a row.
8. WHEN one attachment fails THEN the action SHALL continue the rest of the batch, up to 50 attachments per run.
9. WHEN the action runs THEN it SHALL NOT read or write `AD_PCFIITE.IMAGEM`.
10. WHEN `AtualizaImagemItemPcfi` runs THEN it SHALL NOT write an image.

**Independent Test**: Save one conference photo and two inspection photos. After the action runs, the item grid shows one Conferência and two Inspeção. Running the action again does not duplicate rows. The class name registered in Sankhya stays `AcoesAgendadas.PCFI.SincronizaImagemPcfiAgendada`.

---

## Edge Cases

- WHEN received quantity is zero and divergence is `E` THEN the system SHALL NOT require a photo.
- WHEN the camera is denied THEN the system SHALL keep file attachment available.
- WHEN `FREPBASEFOLDER` is missing THEN the action SHALL fail the run and SHALL NOT mark attachments as copied.
- WHEN the attachment key does not match `NUPCFI_SEQUENCIA_AD_PCFIITE` THEN the action SHALL ignore it.
- WHEN the resolved file path escapes the instance attachment directory THEN the action SHALL ignore it.
- WHEN conference and inspection photos exist for the same item THEN the filter on `ETAPA` SHALL separate them.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| IMG-01 | P1: Tabela | Tasks | Pending |
| IMG-02 | P1: Captura | Tasks | Pending |
| IMG-03 | P1: Captura | Tasks | Pending |
| IMG-04 | P1: Captura | Tasks | Pending |
| IMG-05 | P1: Anexo e ação | Tasks | Pending |
| IMG-06 | P1: Anexo e ação | Tasks | Pending |
| IMG-07 | P1: Anexo e ação | Tasks | Pending |
| IMG-08 | P1: Anexo e ação | Tasks | Pending |

**ID format:** `IMG-NN`

**Coverage:** 8 requirements, mapped in design and tasks.

| Requirement ID | Acceptance criteria |
| --- | --- |
| IMG-01 | Tabela, chave, etapa, blob, `NUATTACH`, filtro, remoção de `IMAGEM` |
| IMG-02 | Conferência com uma foto substituível |
| IMG-03 | Inspeção com até 10 fotos só em `E`/`A` |
| IMG-04 | Descarte ao sair de `E`/`A`; bloqueio ao concluir sem foto |
| IMG-05 | Anexo do Sistema com descrição `Foto PCFI C` ou `Foto PCFI I` |
| IMG-06 | Falha de foto na inspeção não conclui a PCFI |
| IMG-07 | Ação agendada cria, não duplica, substitui conferência e tolera arquivo ausente |
| IMG-08 | Evento legado e campo `IMAGEM` ficam fora do caminho |

---

## Success Criteria

- [ ] Um item com divergência de especificação guarda até 10 fotos de inspeção, visíveis na grade do item e filtráveis por etapa.
- [ ] A conferência continua gravando uma foto, e quantidade, lote, patrimônio e status seguem as regras atuais.
- [ ] A ação agendada já cadastrada passa a preencher `AD_PCFIIMG` e não toca em `AD_PCFIITE.IMAGEM`.
