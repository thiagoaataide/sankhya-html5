package AcoesAgendadas.PCFI;

import br.com.sankhya.jape.vo.DynamicVO;
import br.com.sankhya.jape.wrapper.JapeFactory;
import br.com.sankhya.jape.wrapper.JapeWrapper;
import org.cuckoo.core.ScheduledAction;
import org.cuckoo.core.ScheduledActionContext;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Collection;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class SincronizaImagemPcfiAgendada implements ScheduledAction {
    private static final String INSTANCIA_ANEXO = "AD_PCFIITE";
    private static final String INSTANCIA_IMAGEM = "AD_PCFIIMG";
    private static final String DESCRICAO_CONFERENCIA = "Foto PCFI C";
    private static final String DESCRICAO_SUBSTITUIDA = "Foto PCFI C substituída";
    private static final int LIMITE_POR_EXECUCAO = 50;
    private static final Pattern PK_ITEM = Pattern.compile("^(\\d+)_(\\d+)_AD_PCFIITE$");

    @Override
    public void onTime(ScheduledActionContext context) {
        int processadas = 0;
        int pendentes = 0;
        int falhas = 0;
        try {
            JapeWrapper anexosDao = JapeFactory.dao("AnexoSistema");
            JapeWrapper imagensDao = JapeFactory.dao(INSTANCIA_IMAGEM);
            DynamicVO parametro = JapeFactory.dao("ParametroSistema").findOne("CHAVE = 'FREPBASEFOLDER'");
            if (parametro == null) {
                throw new IllegalStateException("Parâmetro FREPBASEFOLDER não encontrado.");
            }
            Path diretorio = Paths.get(parametro.asString("TEXTO"), "Sistema", "Anexos", INSTANCIA_ANEXO)
                    .toAbsolutePath()
                    .normalize();
            Collection<DynamicVO> anexos = anexosDao.find(
                    "NOMEINSTANCIA = 'AD_PCFIITE' AND DESCRICAO IN ('Foto PCFI C', 'Foto PCFI I') AND CHAVEARQUIVO IS NOT NULL");
            for (DynamicVO anexo : anexos) {
                if (processadas + pendentes + falhas >= LIMITE_POR_EXECUCAO) {
                    break;
                }
                try {
                    String pk = anexo.asString("PKREGISTRO");
                    Matcher item = PK_ITEM.matcher(pk == null ? "" : pk);
                    if (!item.matches()) {
                        continue;
                    }
                    BigDecimal nuAttach = anexo.asBigDecimal("NUATTACH");
                    if (nuAttach == null || imagensDao.findOne("NUATTACH = ?", nuAttach) != null) {
                        continue;
                    }
                    Path arquivo = diretorio.resolve(anexo.asString("CHAVEARQUIVO")).normalize();
                    if (!arquivo.startsWith(diretorio) || !Files.isRegularFile(arquivo)) {
                        pendentes++;
                        continue;
                    }
                    BigDecimal nupcfi = new BigDecimal(item.group(1));
                    BigDecimal sequencia = new BigDecimal(item.group(2));
                    String etapa = DESCRICAO_CONFERENCIA.equals(anexo.asString("DESCRICAO")) ? "C" : "I";
                    if ("C".equals(etapa) && conferenciaMaisNovaJaExiste(imagensDao, nupcfi, sequencia, nuAttach)) {
                        anexosDao.prepareToUpdate(anexo).set("DESCRICAO", DESCRICAO_SUBSTITUIDA).update();
                        processadas++;
                        continue;
                    }
                    if ("C".equals(etapa)) {
                        imagensDao.deleteByCriteria("NUPCFI = ? AND SEQUENCIA = ? AND ETAPA = 'C'", nupcfi, sequencia);
                    }
                    imagensDao.create()
                            .set("NUPCFI", nupcfi)
                            .set("SEQUENCIA", sequencia)
                            .set("SEQIMAGEM", proximaSequencia(imagensDao, nupcfi, sequencia))
                            .set("ETAPA", etapa)
                            .set("IMAGEM", Files.readAllBytes(arquivo))
                            .set("NUATTACH", nuAttach)
                            .save();
                    processadas++;
                } catch (Exception e) {
                    falhas++;
                    System.err.println("Erro ao sincronizar imagem PCFI: " + e.getMessage());
                }
            }
            System.out.println("Ação PCFI finalizada. Processadas: " + processadas + ", pendentes: " + pendentes + ", falhas: " + falhas + ".");
        } catch (Exception e) {
            System.err.println("Erro na ação agendada de imagens PCFI: " + e.getMessage());
            throw new RuntimeException(e);
        }
    }

    private boolean conferenciaMaisNovaJaExiste(JapeWrapper imagensDao, BigDecimal nupcfi, BigDecimal sequencia, BigDecimal nuAttach) throws Exception {
        Collection<DynamicVO> linhas = imagensDao.find("NUPCFI = ? AND SEQUENCIA = ? AND ETAPA = 'C'", nupcfi, sequencia);
        for (DynamicVO linha : linhas) {
            BigDecimal gravado = linha.asBigDecimal("NUATTACH");
            if (gravado != null && gravado.compareTo(nuAttach) > 0) {
                return true;
            }
        }
        return false;
    }

    private BigDecimal proximaSequencia(JapeWrapper imagensDao, BigDecimal nupcfi, BigDecimal sequencia) throws Exception {
        Collection<DynamicVO> linhas = imagensDao.find("NUPCFI = ? AND SEQUENCIA = ?", nupcfi, sequencia);
        int maior = 0;
        for (DynamicVO linha : linhas) {
            BigDecimal atual = linha.asBigDecimal("SEQIMAGEM");
            if (atual != null && atual.intValue() > maior) {
                maior = atual.intValue();
            }
        }
        return BigDecimal.valueOf(maior + 1L);
    }
}
