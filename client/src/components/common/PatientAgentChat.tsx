import { FormEvent, useMemo, useState } from 'react';
import { Bot, Check, MessageCircle, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils';
import { useResumeAgentMutation, useSendAgentMessageMutation, type AgentResponse } from '@/api/agentApi';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export default function PatientAgentChat() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', text: 'Hi! I can help you find a doctor and book an appointment.' },
  ]);
  const [threadId, setThreadId] = useState<string>();
  const [confirmationPending, setConfirmationPending] = useState(false);
  const conversationId = useMemo(() => crypto.randomUUID(), []);
  const [sendMessage, sendState] = useSendAgentMessageMutation();
  const [resumeAgent, resumeState] = useResumeAgentMutation();
  const loading = sendState.isLoading || resumeState.isLoading;

  const appendResponse = (response: AgentResponse) => {
    setThreadId(response.thread_id);
    setConfirmationPending(response.state === 'needs_confirmation');
    setMessages((current) => [...current, { role: 'assistant', text: response.text }]);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || loading) return;
    setText('');
    setMessages((current) => [...current, { role: 'user', text: value }]);
    try {
      if (confirmationPending && threadId) {
        appendResponse(await resumeAgent({ threadId, text: value }).unwrap());
      } else {
        appendResponse(await sendMessage({ text: value, conversationId }).unwrap());
      }
    } catch {
      toast.error('The assistant is temporarily unavailable. Please try again.');
    }
  };

  const confirm = async () => {
    if (!threadId || loading) return;
    setMessages((current) => [...current, { role: 'user', text: 'Confirm appointment' }]);
    try {
      appendResponse(await resumeAgent({ threadId, text: 'Confirm appointment' }).unwrap());
    } catch {
      toast.error('We could not confirm the appointment. Please try again.');
    }
  };

  return (
    <>
      {open && (
        <section className="fixed bottom-24 right-4 z-50 flex h-[min(620px,calc(100vh-7rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl">
          <header className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <div>
                <p className="font-semibold">Clinic assistant</p>
                <p className="text-xs opacity-80">Appointments and doctor discovery</p>
              </div>
            </div>
            <Button variant="ghost" size="icon-sm" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={() => setOpen(false)} aria-label="Close assistant">
              <X className="h-4 w-4" />
            </Button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-[85%] rounded-2xl px-3 py-2 text-sm', message.role === 'user' ? 'rounded-br-sm bg-primary text-primary-foreground' : 'rounded-bl-sm bg-muted')}>
                  {message.text}
                </div>
              </div>
            ))}
            {loading && <div className="text-xs text-muted-foreground">Assistant is thinking…</div>}
            {threadId && confirmationPending && (
              <Button variant="success" size="sm" className="w-full" onClick={confirm} disabled={loading}>
                <Check className="h-4 w-4" /> Confirm appointment
              </Button>
            )}
          </div>

          <form onSubmit={submit} className="flex gap-2 border-t p-3">
            <Input value={text} onChange={(event) => setText(event.target.value)} placeholder="Ask about appointments…" disabled={loading} aria-label="Message assistant" />
            <Button type="submit" size="icon" disabled={loading || !text.trim()} aria-label="Send message">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </section>
      )}
      <Button className="fixed bottom-5 right-5 z-50 h-14 w-14 rounded-full shadow-lg" size="icon" onClick={() => setOpen((value) => !value)} aria-label="Open clinic assistant">
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </Button>
    </>
  );
}
