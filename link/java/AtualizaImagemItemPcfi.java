package br.com.sankhya.pcfi;

import br.com.sankhya.extensions.eventoprogramavel.EventoProgramavelJava;
import br.com.sankhya.jape.event.PersistenceEvent;
import br.com.sankhya.jape.event.TransactionContext;

/** A copia do arquivo para AD_PCFIIMG e feita por SincronizaImagemPcfiAgendada. */
public class AtualizaImagemItemPcfi implements EventoProgramavelJava {
    @Override public void beforeInsert(PersistenceEvent event) throws Exception { }
    @Override public void beforeUpdate(PersistenceEvent event) throws Exception { }
    @Override public void beforeDelete(PersistenceEvent event) throws Exception { }
    @Override public void afterInsert(PersistenceEvent event) throws Exception { }
    @Override public void afterUpdate(PersistenceEvent event) throws Exception { }
    @Override public void afterDelete(PersistenceEvent event) throws Exception { }
    @Override public void beforeCommit(TransactionContext context) throws Exception { }
}
