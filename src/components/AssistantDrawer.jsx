import { useEffect, useRef, useState } from 'react';
import {
  Bot, X, Send, LoaderCircle, ExternalLink, Sparkles,
  Database, Trash2, RotateCcw
} from 'lucide-react';
import { apiGet, apiPost } from '../utils/api';
import { TEXT, LANGUAGES } from '../utils/i18n';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const QUICK_PROMPTS = {
  en: [
    'Which Karnataka schemes support farmers or rural youth?',
    'How do I read NPK and pH for crop prediction?',
    'Where can I find a plumber or tractor rental nearby?',
    'Show official Karnataka scholarship portals.',
  ],
  kn: [
    'ರೈತರು ಮತ್ತು ಯುವಕರಿಗೆ ಕರ್ನಾಟಕದ ಯೋಜನೆಗಳು ಯಾವುವು?',
    'ಬೆಳೆ ಸಲಹೆಗೆ NPK ಮತ್ತು pH ಹೇಗೆ ನಮೂದಿಸಬೇಕು?',
    'ಹತ್ತಿರದ ಪ್ಲಂಬರ್ ಅಥವಾ ಟ್ರ್ಯಾಕ್ಟರ್ ಬಾಡಿಗೆ ಎಲ್ಲಿ ಸಿಗುತ್ತದೆ?',
    'ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್‌ಗಳ ಮಾಹಿತಿ ನೀಡಿ.',
  ],
  hi: [
    'किसानों और ग्रामीण युवाओं के लिए कर्नाटक की योजनाएँ कौन सी हैं?',
    'फसल सुझाव के लिए NPK और pH कैसे दर्ज करें?',
    'पास में प्लंबर या ट्रैक्टर किराया कहाँ मिलेगा?',
    'आधिकारिक छात्रवृत्ति पोर्टल की जानकारी दें।',
  ],
};

export default function AssistantDrawer({ open, onClose, language = 'en', currentModule = 'home' }) {
  const { user } = useAuth();
  const t = TEXT[language] || TEXT.en;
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
          text: `${t.aiErrorPrefix} ${err.message}`,
          mode: 'error',
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="modal-backdrop assistant-backdrop" onClick={onClose}>
      <aside className="assistant-drawer" onClick={(e) => e.stopPropagation()}>
        <header className="assistant-drawer-head">
          <div className="assistant-title-wrap">
            <span className="assistant-modal-icon"><Bot size={22} /></span>
            <div>
              <h2>Gram Sathi AI</h2>
              <small>
                {aiStatus?.configured ? (
                  <><Sparkles size={12} /> {t.aiModeGenerative} ({aiStatus.provider})</>
                ) : (
                  <><Database size={12} /> {t.aiModeFallback}</>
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
                title={t.aiClearChat}
                aria-label={t.aiClearChat}
              >
                <Trash2 size={17} />
              </button>
            )}
            <button type="button" className="modal-close static-close" onClick={onClose} aria-label={t.close}>
              <X size={20} />
            </button>
          </div>
        </header>

        <div className="assistant-context-bar">
          <span>{t.aiContextLabel}: <strong>{currentModule}</strong></span>
          <span>{t.aiLangLabel}: <strong>{activeLangLabel}</strong></span>
        </div>

        <div className="assistant-messages">
          <div className="chat-bubble assistant">
            <p className="chat-text">{t.aiGreeting}</p>
          </div>

          {messages.map((m, idx) => (
            <div key={idx} className={`chat-bubble ${m.role} ${m.mode === 'error' ? 'chat-error' : ''}`}>
              <p className="chat-text">{m.text}</p>
              {m.sources?.length > 0 && (
                <div className="chat-sources">
                  {m.sources.map((src, sIdx) => (
                    <a key={sIdx} href={src.url} target="_blank" rel="noreferrer" className="chat-source-chip">
                      {src.title} ({src.badge}) <ExternalLink size={11} />
                    </a>
                  ))}
                </div>
              )}
              {m.mode && m.mode !== 'system' && m.mode !== 'error' && (
                <small className="chat-mode-tag">
                  {m.mode === 'generative_ai' ? `AI (${m.model})` : t.aiModeFallback}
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
              <RotateCcw size={14} /> {t.aiRetry}
            </button>
          )}

          {sending && (
            <div className="chat-bubble assistant">
              <LoaderCircle className="spin" size={18} /> {t.aiSearching}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="quick-prompts">
          {(QUICK_PROMPTS[language] || QUICK_PROMPTS.en).map((qp) => (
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
            placeholder={t.aiInputPlaceholder}
          />
          <button type="submit" className="primary-btn" disabled={sending} aria-label="Send">
            <Send size={17} />
          </button>
        </form>
      </aside>
    </div>
  );
}
