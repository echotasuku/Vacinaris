import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  FaArrowLeft, FaTimes, FaTrash, FaExclamationTriangle, 
  FaCalendarAlt, FaUndo, FaCheck, FaExternalLinkAlt,
  FaBell, FaInfoCircle
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { 
  ignorarNotificacao, isNotificacaoIgnorada, limparIgnoradas, 
  desIgnorarNotificacao
} from '../utils/notificacoesUtils';
import './Notificacoes.css';

const API_BASE = 'http://127.0.0.1:8080/api';

const Notificacoes = () => {
  const [notificacoes, setNotificacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ aberto: false, notif: null });
  const navigate = useNavigate();
  const token = localStorage.getItem('auth_token');

  // ✅ NOVO: remove linhas repetidas pela MESMA mensagem (eco de banco/fallback).
  // Mantém a primeira ocorrência (a mais recente, já que a API ordena por desc).
  const deduplicar = (lista) => {
    const vistos = new Set();
    return lista.filter((item) => {
      const chave = item.mensagem || `${item.tipo}|${item.recurso_id ?? item.id}`;
      if (vistos.has(chave)) return false;
      vistos.add(chave);
      return true;
    });
  };

  const buscarNotificacoes = useCallback(async () => {
    try {
      setLoading(true);
      let response = await axios.get(`${API_BASE}/notificacoes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      let dados = response.data;
      if (!dados || dados.length === 0) {
        const alt = await axios.get(`${API_BASE}/alertas`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        dados = alt.data;
      }
      
      dados = dados.map((item, i) => {
        return {
          ...item,
          id: item.id || `alerta-${i}`,
          link: '/estoque',
          ignorada: isNotificacaoIgnorada(item.mensagem),
        };
      });

      // ✅ NOVO: aplica a dedupe sobre o resultado, seja de qual fonte vier
      dados = deduplicar(dados);
      
      setNotificacoes(dados);
    } catch (error) {
      console.error('Erro:', error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const abrirDetalhes = (notif) => {
    if (notif.link || notif.tipo) {
      setModal({ aberto: true, notif });
    } else {
      alert('Não foi possível identificar o local deste alerta.');
    }
  };

  const irParaEstoque = () => {
    const params = new URLSearchParams();
    const mensagem = modal.notif?.mensagem || '';

    const matchLote = mensagem.match(/Lote\s+([A-Za-z0-9\-/]+)/i);

    if (matchLote && matchLote[1]) {
      const numeroLote = matchLote[1].trim();
      params.set('busca', numeroLote);
      params.set('lote', numeroLote);
    } else {
      console.warn('Notificação sem número de lote:', mensagem);
      params.set('busca', '');
    }

    navigate(`/estoque?${params.toString()}`);
    fecharModal();
  };

  const fecharModal = () => {
    setModal({ aberto: false, notif: null });
  };

  const excluir = async (id, e) => {
    e.stopPropagation();
    if (String(id).startsWith('alerta-')) {
      alert('Alertas de estoque atualizam automaticamente.');
      return;
    }
    if (!window.confirm('Excluir esta notificação?')) return;
    try {
      await axios.delete(`${API_BASE}/notificacoes/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotificacoes(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error('Erro ao excluir:', err);
      alert('Não foi possível excluir.');
    }
  };

  const marcarLida = async (id, e) => {
    e.stopPropagation();
    if (String(id).startsWith('alerta-')) return;
    try {
      await axios.post(`${API_BASE}/notificacoes/${id}/ler`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotificacoes(prev => prev.map(n => n.id === id ? { ...n, lida: true } : n));
    } catch (e) {}
  };

  const handleIgnorar = (msg, e) => {
    e.stopPropagation();
    ignorarNotificacao(msg);
    setNotificacoes(prev => prev.map(n => n.mensagem === msg ? { ...n, ignorada: true } : n));
  };

  const handleDesIgnorar = (msg, e) => {
    e.stopPropagation();
    desIgnorarNotificacao(msg);
    setNotificacoes(prev => prev.map(n => n.mensagem === msg ? { ...n, ignorada: false } : n));
  };

  const limparIgnorados = () => {
    if (window.confirm('Limpar todos os alertas ignorados?')) {
      limparIgnoradas();
      buscarNotificacoes();
    }
  };

  const getTipoNotificacao = (tipo) => {
    switch (tipo) {
      case 'estoque_baixo':
        return {
          titulo: 'Estoque Baixo',
          icone: <FaExclamationTriangle />,
          cor: 'danger',
          descricao: 'A quantidade em estoque está abaixo do recomendado. Reponha o produto o quanto antes.'
        };
      case 'validade_proxima':
        return {
          titulo: 'Validade Próxima',
          icone: <FaCalendarAlt />,
          cor: 'warning',
          descricao: 'Esta vacina está próxima do vencimento. Verifique o estoque e tome as providências necessárias.'
        };
      default:
        return {
          titulo: 'Alerta do Sistema',
          icone: <FaBell />,
          cor: 'info',
          descricao: 'Verifique as informações no estoque.'
        };
    }
  };

  useEffect(() => {
    buscarNotificacoes();
  }, [buscarNotificacoes]);

  const notificacoesAtivas = notificacoes.filter(n => !n.ignorada);
  const notificacoesIgnoradas = notificacoes.filter(n => n.ignorada);

  return (
    <div className="notificacoes-container">
      {/* ===== HEADER MODERNO ===== */}
      <div className="notificacoes-header">
        <div className="header-top">
          <button className="btn-voltar" onClick={() => navigate('/home')}>
            <FaArrowLeft /> Voltar
          </button>
          <h1>
            <FaBell className="header-icon" />
            Central de Notificações
          </h1>
          {notificacoesIgnoradas.length > 0 && (
            <button className="btn-limpar" onClick={limparIgnorados}>
              <FaTrash /> Limpar Ignoradas ({notificacoesIgnoradas.length})
            </button>
          )}
        </div>
        
        <div className="header-stats">
          <div className="stat-card">
            <div className="stat-number">{notificacoesAtivas.length}</div>
            <div className="stat-label">Ativas</div>
          </div>
          <div className="stat-card ignoradas">
            <div className="stat-number">{notificacoesIgnoradas.length}</div>
            <div className="stat-label">Ignoradas</div>
          </div>
          <div className="stat-card total">
            <div className="stat-number">{notificacoes.length}</div>
            <div className="stat-label">Total</div>
          </div>
        </div>
      </div>

      {/* ===== LISTA DE NOTIFICAÇÕES ===== */}
      <div className="notificacoes-list">
        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Carregando notificações...</p>
          </div>
        ) : notificacoes.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon-wrapper">
              <FaBell className="empty-icon" />
            </div>
            <h3>Tudo limpo! 🎉</h3>
            <p>Não há alertas ou notificações no momento.</p>
          </div>
        ) : (
          <>
            {/* Notificações Ativas */}
            {notificacoesAtivas.length > 0 && (
              <div className="notificacoes-section">
                <h2 className="section-title">
                  <FaBell /> Notificações Ativas
                </h2>
                {notificacoesAtivas.map((n) => {
                  const tipo = getTipoNotificacao(n.tipo);
                  return (
                    <div 
                      key={n.id} 
                      className={`notificacao-card ${tipo.cor} ${n.lida ? 'lida' : ''}`}
                      onClick={() => abrirDetalhes(n)}
                    >
                      <div className="card-icon-wrapper">
                        {tipo.icone}
                      </div>
                      <div className="card-content">
                        <div className="card-header">
                          <h3 className="card-title">{tipo.titulo}</h3>
                          {n.lida && <span className="badge-lida"><FaCheck /> Lida</span>}
                        </div>
                        <p className="card-message">{n.mensagem}</p>
                        <div className="card-footer">
                          <span className="card-date">
                            {new Date(n.created_at || Date.now()).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      </div>
                      <div className="card-actions">
                        {!n.lida && !String(n.id).startsWith('alerta-') && (
                          <button 
                            className="btn-action btn-mark-read" 
                            onClick={(e) => marcarLida(n.id, e)} 
                            title="Marcar como lida"
                          >
                            <FaCheck />
                          </button>
                        )}
                        <button 
                          className="btn-action btn-ignore" 
                          onClick={(e) => handleIgnorar(n.mensagem, e)} 
                          title="Ignorar"
                        >
                          <FaTimes />
                        </button>
                        {!String(n.id).startsWith('alerta-') && (
                          <button 
                            className="btn-action btn-delete" 
                            onClick={(e) => excluir(n.id, e)} 
                            title="Excluir"
                          >
                            <FaTrash />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Notificações Ignoradas */}
            {notificacoesIgnoradas.length > 0 && (
              <div className="notificacoes-section">
                <h2 className="section-title ignored">
                  <FaTimes /> Ignoradas
                </h2>
                {notificacoesIgnoradas.map((n) => {
                  const tipo = getTipoNotificacao(n.tipo);
                  return (
                    <div 
                      key={n.id} 
                      className={`notificacao-card ${tipo.cor} ignorada`}
                      onClick={() => abrirDetalhes(n)}
                    >
                      <div className="card-icon-wrapper">
                        {tipo.icone}
                      </div>
                      <div className="card-content">
                        <div className="card-header">
                          <h3 className="card-title">{tipo.titulo}</h3>
                          <span className="badge-ignored"><FaUndo /> Ignorada</span>
                        </div>
                        <p className="card-message">{n.mensagem}</p>
                      </div>
                      <div className="card-actions">
                        <button 
                          className="btn-action btn-restore" 
                          onClick={(e) => handleDesIgnorar(n.mensagem, e)} 
                          title="Restaurar"
                        >
                          <FaUndo />
                        </button>
                        {!String(n.id).startsWith('alerta-') && (
                          <button 
                            className="btn-action btn-delete" 
                            onClick={(e) => excluir(n.id, e)} 
                            title="Excluir permanentemente"
                          >
                            <FaTrash />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* ===== MODAL MODERNO ===== */}
      {modal.aberto && modal.notif && (
        <div className="modal-overlay" onClick={fecharModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={fecharModal}>
              <FaTimes />
            </button>
            
            {(() => {
              const tipo = getTipoNotificacao(modal.notif.tipo);
              return (
                <>
                  <div className={`modal-header ${tipo.cor}`}>
                    <div className="modal-icon">
                      {tipo.icone}
                    </div>
                    <h2>{tipo.titulo}</h2>
                  </div>

                  <div className="modal-body">
                    <div className="alert-info">
                      <FaInfoCircle />
                      <p>{tipo.descricao}</p>
                    </div>

                    <div className="alert-message">
                      <strong>Detalhes:</strong>
                      <p>{modal.notif.mensagem}</p>
                    </div>

                    <div className="alert-metadata">
                      <span className="meta-item">
                        <FaCalendarAlt /> 
                        {new Date(modal.notif.created_at || Date.now()).toLocaleString('pt-BR')}
                      </span>
                      {modal.notif.lote && (
                        <span className="meta-item">
                          <FaExternalLinkAlt /> 
                          Lote: {modal.notif.lote}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button className="btn-modal-secondary" onClick={fecharModal}>
                      Fechar
                    </button>
                    <button className="btn-modal-primary" onClick={irParaEstoque}>
                      <FaExternalLinkAlt /> Ir para Estoque
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};

export default Notificacoes;