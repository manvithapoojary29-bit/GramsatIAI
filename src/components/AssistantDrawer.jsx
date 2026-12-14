import { useEffect, useRef, useState } from 'react';
import {
  Bot, X, Send, LoaderCircle, ExternalLink, Sparkles,
  Database, Trash2, RotateCcw
} from 'lucide-react';
import { apiGet, apiPost } from '../utils/api';
import { LANGUAGES, MODULE_LABELS, pickLang } from '../i18n';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function AssistantDrawer({ open, onClose, language = 'en', currentModule = 'home' }) {
  const { user } = useAuth();
  const { dict, t } = useLanguage();
  const [aiStatus, setAiStatus] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState('');
  const [messages, setMessages] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    apiGet('/api/assistant/status')
      .then(setAiStatus)
      .catch(() => setAiStatus({ configured: false, provider: 'unreachable' }));
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  if (!open) return null;

  const activeLangLabel = LANGUAGES.find((l) => l.code === language)?.label || 'English';
  const moduleLabel = MODULE_LABELS[currentModule]
    ? pickLang(language, MODULE_LABELS[currentModule])
    : currentModule;
  const quickPrompts = Array.isArray(dict.aiQuickPrompts) ? dict.aiQuickPrompts : [];

  async function sendMessage(textToSend = input) {
    const clean = textToSend.trim();
    if (!clean || sending) return;

    setLastFailedPrompt('');
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setInput('');
    setSending(true);

    try {
      const data = await apiPost('/api/assistant/chat', {
        message: clean,
        moduleContext: currentModule,
        language,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply,
          mode: data.mode,
          model: data.model,
          sources: data.sources || [],
        },
      ]);

      if (user) {
        supabase
          .from('assistant_conversations')
          .insert({
            user_id: user.id,
            module_context: currentModule,
            language,
            user_message: clean,
            assistant_reply: data.reply,
            mode: data.mode,
          })
          .then(() => {});
      }
    } catch (err) {
      setLastFailedPrompt(clean);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `${t('aiErrorPrefix')} ${err.message}`,
          mode: 'error',
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  const badgeTranslationMap = {
    'Verified from official source': t('schemes.statusVerified'),
    'Needs verification': t('schemes.statusNeedsVerification'),
    'Historical or outdated record': t('schemes.statusHistorical'),
    Government: t('jobs.sectorGov'),
    Private: t('jobs.sectorPriv'),
    'Skill & Employment': t('jobs.sectorSkill'),
    'Self-Employment': t('jobs.sectorSelf'),
  };

  function translateSourceBadge(badge) {
    return badgeTranslationMap[badge] || badge;
  }

  return (
    <div className="modal-backdrop assistant-backdrop" onClick={onClose}>
      <aside className="assistant-drawer" onClick={(e) => e.stopPropagation()}>
        <header className="assistant-drawer-head">
          <div className="assistant-title-wrap">
            <span className="assistant-modal-icon"><Bot size={22} /></span>
            <div>
              <h2>{t('aiTitle')}</h2>
              <small>
                {aiStatus?.configured ? (
                  <><Sparkles size={12} /> {t('aiModeGenerative')} ({aiStatus.provider})</>
                ) : (
                  <><Database size={12} /> {t('aiModeFallback')}</>
                )}
              </small>
            </div>
          </div>
          <div className="action-btn-group">
            {messages.length > 0 && (
              <button
                type="button"
                className="modal-close static-close"
                onClick={() => { setMessages([]); setLastFailedPrompt(''); }}
                title={t('aiClearChat')}
                aria-label={t('aiClearChat')}
              >
                <Trash2 size={17} />
              </button>
            )}
            <button type="button" className="modal-close static-close" onClick={onClose} aria-label={t('close')}>
              <X size={20} />
            </button>
          </div>
        </header>

        <div className="assistant-context-bar">
          <span>{t('aiContextLabel')}: <strong>{moduleLabel}</strong></span>
          <span>{t('aiLangLabel')}: <strong>{activeLangLabel}</strong></span>
        </div>

        <div className="assistant-messages">
          <div className="chat-bubble assistant">
            <p className="chat-text">{t('aiGreeting')}</p>
          </div>

          {messages.map((m, idx) => (
            <div key={idx} className={`chat-bubble ${m.role} ${m.mode === 'error' ? 'chat-error' : ''}`}>
              <p className="chat-text">{m.text}</p>
              {m.sources?.length > 0 && (
                <div className="chat-sources">
                  {m.sources.map((src, sIdx) => (
                    <a key={sIdx} href={src.url} target="_blank" rel="noreferrer" className="chat-source-chip">
                      {src.title} ({translateSourceBadge(src.badge)}) <ExternalLink size={11} />
                    </a>
                  ))}
                </div>
              )}
              {m.mode && m.mode !== 'system' && m.mode !== 'error' && (
                <small className="chat-mode-tag">
                  {m.mode === 'generative_ai' ? `AI (${m.model})` : t('aiModeFallback')}
                </small>
              )}
            </div>
          ))}

          {lastFailedPrompt && !sending && (
            <button
              type="button"
              className="secondary-btn btn-sm inline-btn"
              onClick={() => sendMessage(lastFailedPrompt)}
            >
              <RotateCcw size={14} /> {t('aiRetry')}
            </button>
          )}

          {sending && (
            <div className="chat-bubble assistant">
              <LoaderCircle className="spin" size={18} /> {t('aiSearching')}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="quick-prompts">
          {quickPrompts.map((qp) => (
            <button type="button" key={qp} className="chip-btn" onClick={() => sendMessage(qp)}>
              {qp}
            </button>
          ))}
        </div>

        <form
          className="assistant-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('aiInputPlaceholder')}
          />
          <button type="submit" className="primary-btn" disabled={sending} aria-label={t('aiSendLabel')}>
            <Send size={17} />
          </button>
        </form>
      </aside>
    </div>
  );
}
