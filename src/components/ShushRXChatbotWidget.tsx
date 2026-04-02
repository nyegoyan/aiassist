import { FormEvent, useMemo, useRef, useState } from 'react';

type Role = 'assistant' | 'user';

type Message = {
  id: string;
  role: Role;
  content: string;
  timestamp: string;
};

const QUICK_ACTIONS = [
  'Refill a prescription',
  'Check side effects',
  'Talk to a pharmacist',
  'Pharmacy hours near me',
] as const;

const STYLES = `
.shushrx-widget, .shushrx-widget * { box-sizing: border-box; font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
.shushrx-widget { width: min(100%, 560px); margin-inline: auto; color: #102340; }
.shushrx-launcher { appearance: none; border: none; background: #174ba6; color: #fff; border-radius: 999px; padding: 10px 14px; font-weight: 600; cursor: pointer; margin-bottom: 8px; }
.shushrx-panel { background: #fff; border: 1px solid #d6e3f8; border-radius: 16px; box-shadow: 0 12px 34px rgba(16, 35, 64, 0.14); overflow: hidden; }
.shushrx-header { padding: 14px 16px; border-bottom: 1px solid #e8effc; background: linear-gradient(180deg, #edf3ff 0%, #ffffff 100%); }
.shushrx-title { margin: 0; font-size: 16px; }
.shushrx-subtitle { margin: 4px 0 0; font-size: 13px; color: #4b6490; }
.shushrx-actions { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 14px; border-bottom: 1px solid #e8effc; }
.shushrx-actions button { border: 1px solid #c8d8f4; background: #f6f9ff; border-radius: 999px; padding: 6px 10px; font-size: 12px; cursor: pointer; }
.shushrx-log { min-height: 320px; max-height: 430px; overflow: auto; padding: 14px; background: #f7faff; }
.shushrx-bubble { max-width: 82%; margin: 0 0 10px; border-radius: 14px; padding: 10px; font-size: 14px; line-height: 1.35; }
.shushrx-bubble[data-role='assistant'] { background: #fff; border: 1px solid #dce8fb; }
.shushrx-bubble[data-role='user'] { margin-left: auto; background: #174ba6; color: #fff; }
.shushrx-time { display: block; margin-top: 5px; font-size: 11px; opacity: .8; }
.shushrx-typing { display: inline-flex; gap: 4px; align-items: center; background: #fff; border: 1px solid #dce8fb; border-radius: 14px; padding: 10px; }
.shushrx-typing span { width: 7px; height: 7px; border-radius: 999px; background: #6e86b2; animation: shushrx-pulse 1s ease-in-out infinite; }
.shushrx-typing span:nth-child(2) { animation-delay: .2s; }
.shushrx-typing span:nth-child(3) { animation-delay: .4s; }
@keyframes shushrx-pulse { 0%,100% { transform: translateY(0); opacity: .45; } 50% { transform: translateY(-3px); opacity: 1; } }
.shushrx-compose { display: flex; gap: 8px; padding: 12px; border-top: 1px solid #e8effc; }
.shushrx-compose input { flex: 1; border: 1px solid #c9d8f2; border-radius: 10px; padding: 10px; font-size: 14px; }
.shushrx-compose button { border: none; border-radius: 10px; background: #174ba6; color: #fff; font-weight: 600; padding: 0 14px; }
.shushrx-compose button:disabled { opacity: .5; cursor: not-allowed; }
.shushrx-disclaimer { margin: 8px 2px 0; font-size: 11px; color: #5f759d; }
.shushrx-sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; clip: rect(0,0,0,0); overflow: hidden; border: 0; }
`;

const formatNow = () =>
  new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date());

const nextReply = (input: string) => {
  const value = input.toLowerCase();

  if (value.includes('refill')) {
    return 'I can help start a refill. Share the medication name and pharmacy, and I will guide the request flow.';
  }

  if (value.includes('side effect') || value.includes('reaction')) {
    return 'I can provide general safety information. If symptoms are severe, sudden, or concerning, call emergency services now.';
  }

  if (value.includes('pharmacist') || value.includes('doctor')) {
    return 'I can help you request pharmacist follow-up. Please add your callback number and preferred contact window.';
  }

  if (value.includes('hour') || value.includes('open') || value.includes('close')) {
    return 'I can help locate pharmacy hours. Share your city or ZIP code and I can guide you to the closest option.';
  }

  return 'I can help with refills, side effects, and pharmacy support. Tell me what you need and I will walk you through it.';
};

const createMessage = (role: Role, content: string): Message => ({
  id: crypto.randomUUID(),
  role,
  content,
  timestamp: formatNow(),
});

export function ShushRXChatbotWidget() {
  const [isOpen, setIsOpen] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    createMessage(
      'assistant',
      "Hi, I’m your ShushRX assistant. I can help with refill guidance, medication questions, and pharmacy support.",
    ),
  ]);

  const endRef = useRef<HTMLDivElement | null>(null);

  const canSend = useMemo(() => draft.trim().length > 0 && !isTyping, [draft, isTyping]);

  const send = (content: string) => {
    const trimmed = content.trim();
    if (!trimmed || isTyping) return;

    setMessages((prev) => [...prev, createMessage('user', trimmed)]);
    setDraft('');
    setIsTyping(true);

    window.setTimeout(() => {
      setMessages((prev) => [...prev, createMessage('assistant', nextReply(trimmed))]);
      setIsTyping(false);
      window.requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }));
    }, 550);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(draft);
  };

  return (
    <section className="shushrx-widget" aria-label="ShushRX chatbot widget">
      <style>{STYLES}</style>

      <button
        type="button"
        className="shushrx-launcher"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
      >
        {isOpen ? 'Hide assistant' : 'Open assistant'}
      </button>

      {isOpen && (
        <div className="shushrx-panel" role="dialog" aria-modal="false" aria-label="ShushRX assistant panel">
          <header className="shushrx-header">
            <h2 className="shushrx-title">ShushRX Assistant</h2>
            <p className="shushrx-subtitle">Fast guidance for medication and pharmacy needs</p>
          </header>

          <div className="shushrx-actions" aria-label="Suggested actions">
            {QUICK_ACTIONS.map((action) => (
              <button key={action} type="button" onClick={() => send(action)}>
                {action}
              </button>
            ))}
          </div>

          <div className="shushrx-log" aria-live="polite">
            {messages.map((message) => (
              <article key={message.id} className="shushrx-bubble" data-role={message.role}>
                <p>{message.content}</p>
                <time className="shushrx-time">{message.timestamp}</time>
              </article>
            ))}

            {isTyping && (
              <div className="shushrx-typing" aria-label="Assistant is typing">
                <span />
                <span />
                <span />
              </div>
            )}

            <div ref={endRef} />
          </div>

          <form className="shushrx-compose" onSubmit={onSubmit}>
            <label htmlFor="shushrx-input" className="shushrx-sr-only">
              Ask ShushRX assistant
            </label>
            <input
              id="shushrx-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask about refills, interactions, pharmacy support..."
              autoComplete="off"
            />
            <button type="submit" disabled={!canSend}>
              Send
            </button>
          </form>
        </div>
      )}

      <p className="shushrx-disclaimer">
        Informational support only. For emergencies, call 911 immediately.
      </p>
    </section>
  );
}
