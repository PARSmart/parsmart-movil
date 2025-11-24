"use client";

import { useState, useEffect, useRef } from 'react';
import { Send, Mic, Paperclip, Settings, StopCircle, Trash2, Plus, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// Types
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  type?: 'text' | 'image' | 'file';
  fileName?: string;
  expediente?: string; // New field for structured data
}

interface WebhookConfig {
  id: string;
  name: string;
  url: string;
}

interface N8nResponse {
  status: string;
  agent: string;
  message: string;
  timestamp: string;
  data?: {
    expediente?: string;
  };
  // Fallback for legacy or raw text responses
  output?: string;
  text?: string;
}

export default function Home() {
  // State
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Settings State
  const [sessionId, setSessionId] = useState('');
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [activeWebhookId, setActiveWebhookId] = useState('');

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  // Load Settings on Mount
  useEffect(() => {
    const savedSessionId = localStorage.getItem('parsmart_sessionId') || `session_${Math.random().toString(36).substr(2, 9)}`;
    const savedWebhooks = JSON.parse(localStorage.getItem('parsmart_webhooks') || '[]');
    const savedActiveId = localStorage.getItem('parsmart_activeWebhookId') || '';

    setSessionId(savedSessionId);
    setWebhooks(savedWebhooks);
    setActiveWebhookId(savedActiveId);

    // Initialize Web Speech API
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      // @ts-ignore
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'es-ES';

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputValue((prev) => prev + ' ' + transcript);
        setIsRecording(false);
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsRecording(false);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };
    }
  }, []);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [inputValue]);

  // Format timestamp
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Handlers
  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;
    if (!activeWebhookId) {
      alert('Por favor configura y selecciona un Webhook primero en ajustes.');
      setShowSettings(true);
      return;
    }

    const activeWebhook = webhooks.find(w => w.id === activeWebhookId);
    if (!activeWebhook) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: Date.now(),
      type: 'text'
    };

    setMessages(prev => [...prev, newMessage]);
    setInputValue('');
    setIsLoading(true);

    // Reset height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    try {
      const response = await fetch('/api/proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: activeWebhook.url,
          data: {
            chatInput: newMessage.content,
            sessionId: sessionId
          }
        })
      });

      const rawData = await response.json();

      // Handle array response (legacy) or object response (new schema)
      // If it's an array, take the first item. If object, use it directly.
      const data: N8nResponse = Array.isArray(rawData) ? rawData[0] : rawData;

      let botContent = '';
      let expediente = undefined;
      let timestamp = Date.now();

      // Logic to parse the new schema vs legacy/fallback
      if (data.status === 'success' && data.message) {
        botContent = data.message;
        if (data.data?.expediente) {
          expediente = data.data.expediente;
        }
        if (data.timestamp) {
          const parsedTime = Date.parse(data.timestamp);
          if (!isNaN(parsedTime)) timestamp = parsedTime;
        }
      } else {
        // Fallback for legacy or simple text responses
        botContent = data.output || data.text || (typeof data === 'string' ? data : JSON.stringify(data));
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: botContent,
        timestamp: timestamp,
        type: 'text',
        expediente: expediente
      };
      setMessages(prev => [...prev, botMessage]);

    } catch {
      console.error('Error sending message');
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Ocurrió un error al conectar con PARSmart. Por favor intenta de nuevo.',
        timestamp: Date.now(),
        type: 'text'
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!activeWebhookId) {
      alert('Por favor configura y selecciona un Webhook primero en ajustes.');
      setShowSettings(true);
      return;
    }

    const activeWebhook = webhooks.find(w => w.id === activeWebhookId);
    if (!activeWebhook) return;

    // Convert to Base64
    const reader = new FileReader();
    reader.onload = async () => {
      const base64String = reader.result as string;

      const newMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: `Archivo: ${file.name}`,
        timestamp: Date.now(),
        type: 'file',
        fileName: file.name
      };

      setMessages(prev => [...prev, newMessage]);
      setIsLoading(true);

      try {
        const response = await fetch('/api/proxy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            webhookUrl: activeWebhook.url,
            data: {
              chatInput: `[Archivo enviado: ${file.name}]`,
              sessionId: sessionId,
              attachments: [{
                name: file.name,
                mime: file.type,
                dataBase64: base64String,
                type: file.type
              }]
            }
          })
        });

        const rawData = await response.json();
        const data: N8nResponse = Array.isArray(rawData) ? rawData[0] : rawData;

        let botContent = '';

        if (data.status === 'success' && data.message) {
          botContent = data.message;
        } else {
          botContent = data.output || data.text || "Archivo procesado exitosamente.";
        }

        const botMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: botContent,
          timestamp: Date.now(),
          type: 'text'
        };
        setMessages(prev => [...prev, botMessage]);

      } catch (error) {
        console.error('Error uploading file:', error);
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'assistant',
          content: 'Error al subir el archivo.',
          timestamp: Date.now()
        }]);
      } finally {
        setIsLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
      setIsRecording(true);
    }
  };

  // Settings Handlers
  const saveSettings = () => {
    localStorage.setItem('parsmart_sessionId', sessionId);
    localStorage.setItem('parsmart_webhooks', JSON.stringify(webhooks));
    localStorage.setItem('parsmart_activeWebhookId', activeWebhookId);
    setShowSettings(false);
  };

  const addWebhook = () => {
    const newWebhook = { id: Date.now().toString(), name: 'Nuevo Bot', url: '' };
    setWebhooks([...webhooks, newWebhook]);
    if (!activeWebhookId) setActiveWebhookId(newWebhook.id);
  };

  const updateWebhook = (id: string, field: 'name' | 'url', value: string) => {
    setWebhooks(webhooks.map(w => w.id === id ? { ...w, [field]: value } : w));
  };

  const deleteWebhook = (id: string) => {
    setWebhooks(webhooks.filter(w => w.id !== id));
    if (activeWebhookId === id) setActiveWebhookId('');
  };

  // Get active bot name
  const activeBotName = webhooks.find(w => w.id === activeWebhookId)?.name || '';

  return (
    <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
      {/* Hide Next.js Dev Indicator via CSS hack */}
      <style jsx global>{`
        /* Hide Next.js Development Indicator (N icon) */
        [data-nextjs-toast],
        #__next-build-watcher,
        nextjs-portal,
        [id^="__next"],
        [class*="__next"],
        [data-nextjs-data],
        [data-nextjs-scroll-focus-boundary] > div:first-child {
          display: none !important;
          opacity: 0 !important;
          visibility: hidden !important;
          pointer-events: none !important;
        }
        /* Custom scrollbar for markdown content */
        .markdown-content ul { list-style-type: disc; padding-left: 1.5rem; margin-bottom: 0.5rem; }
        .markdown-content ol { list-style-type: decimal; padding-left: 1.5rem; margin-bottom: 0.5rem; }
        .markdown-content p { margin-bottom: 0.5rem; }
        .markdown-content strong { color: #F3D878; font-weight: 700; }
        .markdown-content a { color: #F3D878; text-decoration: underline; }
`}</style>

      {/* Header */}
      <header className="flex items-center justify-between p-4 glass border-b border-white/10 z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-lg shadow-gold-500/20">
            <span className="font-bold text-black text-xs">PS</span>
          </div>
          <div className="flex flex-col">
            <h1 className="text-lg font-bold tracking-tight text-white leading-none">PARSmart</h1>
            {activeBotName && (
              <span className="text-[10px] text-gold-400 font-medium tracking-wide uppercase mt-0.5">
                {activeBotName}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => setShowSettings(true)}
          className="p-2 rounded-full hover:bg-white/10 transition-colors text-gold-400"
        >
          <Settings size={20} />
        </button>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground opacity-50">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
              <span className="text-2xl">✨</span>
            </div>
            <p>Inicia una conversación</p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "flex w-full flex-col gap-1",
              msg.role === 'user' ? "items-end" : "items-start"
            )}
          >
            <div
              className={cn(
                "max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed shadow-lg backdrop-blur-sm relative group",
                msg.role === 'user'
                  ? "bg-gold-600 text-black rounded-tr-sm font-medium"
                  : "bg-white/10 text-white rounded-tl-sm border border-white/5"
              )}
            >
              {/* Expediente Badge if present */}
              {msg.expediente && (
                <div className="mb-2 flex items-center gap-1 bg-gold-500/20 px-2 py-0.5 rounded text-[10px] text-gold-300 w-fit border border-gold-500/30">
                  <FileText size={10} />
                  <span>Exp: {msg.expediente}</span>
                </div>
              )}

              {/* Message Content with Markdown Support */}
              <div className="markdown-content">
                {msg.role === 'assistant' ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {msg.content}
                  </ReactMarkdown>
                ) : (
                  msg.content
                )}
              </div>
            </div>

            {/* Timestamp */}
            <span className="text-[10px] text-white/30 px-1">
              {formatTime(msg.timestamp)}
            </span>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white/5 p-3 rounded-2xl rounded-tl-sm flex gap-1">
              <div className="w-2 h-2 bg-gold-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-gold-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-gold-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <footer className="p-4 glass border-t border-white/10 z-10">
        <div className="flex items-end gap-2">
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-3 rounded-full bg-white/5 text-gold-400 hover:bg-white/10 transition-colors mb-0.5"
          >
            <Paperclip size={20} />
          </button>

          <div className="flex-1 relative bg-white/5 border border-white/10 rounded-3xl overflow-hidden focus-within:border-gold-500/50 transition-colors">
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder="Escribe un mensaje..."
              rows={1}
              className="w-full bg-transparent py-3 px-4 text-white placeholder:text-white/30 focus:outline-none resize-none max-h-32 scrollbar-hide"
              style={{ minHeight: '48px' }}
            />
          </div>

          {inputValue.trim() ? (
            <button
              onClick={handleSendMessage}
              className="p-3 rounded-full bg-gold-500 text-black hover:bg-gold-400 transition-colors shadow-[0_0_15px_rgba(212,175,55,0.3)] mb-0.5"
            >
              <Send size={20} />
            </button>
          ) : (
            <button
              onClick={toggleRecording}
              className={cn(
                "p-3 rounded-full transition-all duration-300 mb-0.5",
                isRecording
                  ? "bg-red-500 text-white animate-pulse"
                  : "bg-white/5 text-gold-400 hover:bg-white/10"
              )}
            >
              {isRecording ? <StopCircle size={20} /> : <Mic size={20} />}
            </button>
          )}
        </div>
      </footer>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#121212] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5">
              <h2 className="text-lg font-bold text-gold-400">Configuración</h2>
              <button onClick={saveSettings} className="text-sm text-white/60 hover:text-white">Cerrar</button>
            </div>

            <div className="p-4 overflow-y-auto space-y-6">
              {/* Session ID */}
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-wider text-white/40 font-semibold">Session ID</label>
                <input
                  type="text"
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  className="w-full bg-black border border-white/10 rounded-lg p-3 text-white focus:border-gold-500/50 outline-none font-mono text-sm"
                />
                <p className="text-[10px] text-white/30">Identificador único para mantener el contexto de la charla.</p>
              </div>

              {/* Webhooks */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs uppercase tracking-wider text-white/40 font-semibold">Mis Bots (Webhooks)</label>
                  <button onClick={addWebhook} className="text-gold-400 hover:text-gold-300 flex items-center gap-1 text-xs">
                    <Plus size={14} /> Nuevo
                  </button>
                </div>

                <div className="space-y-3">
                  {webhooks.map((webhook) => (
                    <div key={webhook.id} className={cn(
                      "p-3 rounded-xl border transition-all",
                      activeWebhookId === webhook.id
                        ? "bg-gold-500/10 border-gold-500/50"
                        : "bg-white/5 border-white/5"
                    )}>
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            checked={activeWebhookId === webhook.id}
                            onChange={() => setActiveWebhookId(webhook.id)}
                            className="accent-gold-500"
                          />
                          <input
                            type="text"
                            value={webhook.name}
                            onChange={(e) => updateWebhook(webhook.id, 'name', e.target.value)}
                            className="bg-transparent text-white font-medium focus:outline-none w-32"
                            placeholder="Nombre del Bot"
                          />
                        </div>
                        <button onClick={() => deleteWebhook(webhook.id)} className="text-white/20 hover:text-red-400">
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={webhook.url}
                        onChange={(e) => updateWebhook(webhook.id, 'url', e.target.value)}
                        className="w-full bg-black/50 border border-white/5 rounded p-2 text-xs text-white/70 font-mono focus:border-gold-500/30 outline-none"
                        placeholder="https://n8n.tu-dominio.com/webhook/..."
                      />
                    </div>
                  ))}
                  {webhooks.length === 0 && (
                    <p className="text-center text-white/20 text-sm py-4">No hay bots configurados.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-white/10 bg-white/5">
              <button
                onClick={saveSettings}
                className="w-full bg-gold-600 hover:bg-gold-500 text-black font-bold py-3 rounded-xl transition-colors"
              >
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
