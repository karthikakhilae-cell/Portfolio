import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Bot, User, Loader2 } from "lucide-react";
import Markdown from "react-markdown";
import { track } from "../../lib/analytics";
import type { Action, Answer } from "../../lib/laura";

interface Message {
  role: "user" | "model";
  text: string;
  suggestions?: string[];
  actions?: Action[];
  offline?: boolean;
}

const JOB = "Match him to a job description";
const FOLLOW_UPS = ["Show me his best projects", "What if equipment is 8 weeks late?", JOB];

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [askingJob, setAskingJob] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "model",
      text: "Hi there! I'm Laura, Akhil's digital assistant. Ask me about his work, planning or data centres, or paste a job description. I'm an AI, so I can get things wrong.",
      suggestions: ["What makes Akhil different?", "How does a data centre stay cool?", "What if equipment is 8 weeks late?", JOB]
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showHello, setShowHello] = useState(false);
  const [greeting, setGreeting] = useState("Hello! 👋");
  const scrollRef = useRef<HTMLDivElement>(null);
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);

  const resetIdleTimer = () => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (!isOpen) {
      idleTimerRef.current = setTimeout(() => {
        const prompts = [
          "Still there? I'm ready to chat! 🤖",
          "Want to see Akhil's latest projects? 🚀",
          "Is your P6 schedule healthy? 📊",
          "Need help navigating the site? 🗺️"
        ];
        setGreeting(prompts[Math.floor(Math.random() * prompts.length)]);
        setShowHello(true);
        setTimeout(() => setShowHello(false), 8000);
      }, 30000);
    }
  };

  useEffect(() => {
    resetIdleTimer();
    return () => { if (idleTimerRef.current) clearTimeout(idleTimerRef.current); };
  }, [isOpen]);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) setGreeting("Good morning! ☀️");
    else if (hour >= 12 && hour < 17) setGreeting("Good afternoon! ☕");
    else if (hour >= 17 && hour < 21) setGreeting("Good evening! 🌙");
    else setGreeting("Good night! 😴");
    const show = setTimeout(() => setShowHello(true), 2000);
    const hide = setTimeout(() => setShowHello(false), 10000);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, []);

  useEffect(() => {
    // Put the newest question at the top, so a long answer is read from its start
    const box = scrollRef.current;
    const asked = box?.querySelectorAll<HTMLElement>("[data-role=user]");
    const last = asked?.[asked.length - 1];
    if (box && last) box.scrollTop += last.getBoundingClientRect().top - box.getBoundingClientRect().top - 16;
  }, [messages, isTyping]);

  const handleSend = async (text = input) => {
    const message = text.trim();
    if (!message || isLoading) return;
    if (message === JOB) {
      setAskingJob(true);
      return;
    }
    setInput("");
    setAskingJob(false);
    setMessages((prev) => [...prev, { role: "user", text: message }]);
    setIsLoading(true);
    setIsTyping(true);
    setIsGenerating(true);
    track("assistant_question");

    let answer: Answer | null = null;
    try {
      const history = messages.slice(1).slice(-6).map((m) => ({ role: m.role === "model" ? "assistant" : "user", content: m.text }));
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, page: pathname }),
      });
      if (res.ok) answer = await res.json();
    } catch {
      // answered from the site's own content below
    }
    const offline = !answer?.reply;
    if (offline) answer = (await import("../../lib/laura")).localAnswer(message);
    setMessages((prev) => [...prev, { role: "model", text: answer!.reply, actions: answer!.actions, suggestions: FOLLOW_UPS.filter((f) => f !== message), offline }]);
    setIsLoading(false);
    setIsTyping(false);
    setIsGenerating(false);
    resetIdleTimer();
  };

  // The schedule checker can hand over a question
  const sendRef = useRef(handleSend);
  sendRef.current = handleSend;
  useEffect(() => {
    const ask = (e: Event) => { setIsOpen(true); sendRef.current((e as CustomEvent<string>).detail); };
    window.addEventListener("laura:ask", ask);
    return () => window.removeEventListener("laura:ask", ask);
  }, []);

  const go = (a: Action) => {
    if (a.draft) try { sessionStorage.setItem("laura-draft", a.draft); } catch { /* the form opens empty */ }
    navigate(a.path);
    if (window.innerWidth < 800) setIsOpen(false);
  };

  return (
    <>
      {/* Floating Doll */}
      <div className="fixed bottom-4 right-4 md:bottom-8 md:right-8 z-[100]">
        <AnimatePresence>
          {showHello && !isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.8 }}
              className="absolute bottom-24 md:bottom-28 right-0"
            >
              <div className="bg-white/90 backdrop-blur-md px-5 py-3 rounded-2xl shadow-2xl border border-line/10 text-[11px] font-bold uppercase tracking-widest text-ink/60 whitespace-nowrap relative">
                {greeting}
                <div className="absolute -bottom-2 right-8 w-4 h-4 bg-white/90 rotate-45 border-r border-b border-line/10" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.1, 0.2] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-3 bg-ink/20 rounded-full blur-md"
        />

        <motion.div animate={{ y: [0, -15, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>
          <motion.button
            id="ai-assistant-toggle"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            aria-label="Ask Laura, the AI assistant"
            onClick={() => setIsOpen(!isOpen)}
            className="relative w-14 h-14 md:w-16 md:h-16 bg-gradient-to-b from-white to-bg text-ink rounded-[1.5rem] md:rounded-[2rem] flex flex-col items-center justify-center shadow-[0_10px_30px_rgba(0,0,0,0.1)] border border-white/50 overflow-hidden group"
          >
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex gap-2">
                <motion.div animate={{ scaleY: [1, 0.1, 1] }} transition={{ duration: 4, repeat: Infinity, repeatDelay: 3 }} className="w-2 h-2 bg-ink rounded-full" />
                <motion.div animate={{ scaleY: [1, 0.1, 1] }} transition={{ duration: 4, repeat: Infinity, repeatDelay: 3 }} className="w-2 h-2 bg-ink rounded-full" />
              </div>
              <motion.div animate={{ width: isOpen ? 12 : 8 }} className="h-1 bg-ink/20 rounded-full" />
            </div>
            {isGenerating && (
              <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity }} className="absolute top-2 right-2 w-2 h-2 bg-accent rounded-full" />
            )}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          </motion.button>
        </motion.div>
      </div>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="ai-assistant-window"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-20 right-4 md:bottom-28 md:right-8 z-[100] w-[calc(100vw-2rem)] sm:w-[400px] h-[calc(100vh-12rem)] md:h-[calc(100vh-10rem)] max-h-[600px] bg-white rounded-3xl shadow-[0_30px_90px_rgba(0,0,0,0.2)] border border-line/10 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 border-b border-line/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-bg rounded-full flex flex-col items-center justify-center text-ink border border-line/5">
                  <div className="flex gap-1 mb-0.5">
                    <motion.div animate={{ scaleY: [1, 0.1, 1] }} transition={{ duration: 4, repeat: Infinity, repeatDelay: 4 }} className="w-1 h-1 bg-ink rounded-full" />
                    <motion.div animate={{ scaleY: [1, 0.1, 1] }} transition={{ duration: 4, repeat: Infinity, repeatDelay: 4 }} className="w-1 h-1 bg-ink rounded-full" />
                  </div>
                  <Bot className="w-3 h-3 opacity-30" />
                </div>
                <div>
                  <div className="text-sm font-bold uppercase tracking-widest text-ink">Laura</div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                    <span className="text-[10px] text-ink/40 font-bold uppercase tracking-widest">Digital Companion</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} aria-label="Close" className="text-muted hover:text-ink transition-colors p-2">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  data-role={m.role}
                  initial={{ opacity: 0, x: m.role === "user" ? 20 : -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div className="space-y-3 max-w-[85%]">
                    <div className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${m.role === "user" ? "bg-ink text-white" : "bg-bg text-ink border border-line/5"}`}>
                        {m.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                      </div>
                      <div className={`p-4 rounded-2xl text-sm leading-relaxed ${m.role === "user" ? "bg-ink text-white rounded-tr-none" : "bg-bg text-ink rounded-tl-none border border-line/5"}`}>
                        <div className="laura-md relative break-words">
                          {m.role === "user" ? (m.text.length > 300 ? `${m.text.slice(0, 300)}...` : m.text) : <Markdown disallowedElements={["img"]}>{m.text}</Markdown>}
                          {isGenerating && i === messages.length - 1 && m.role === "model" && (
                            <motion.span
                              animate={{ opacity: [0, 1, 0] }}
                              transition={{ duration: 0.8, repeat: Infinity }}
                              className="inline-block w-1.5 h-4 bg-accent ml-1 translate-y-0.5"
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {m.actions && m.actions.length > 0 && (
                      <div className="flex flex-wrap gap-2 ml-11">
                        {m.actions.map((a) => (
                          <button key={a.label} onClick={() => go(a)} className="px-4 py-2 bg-accent text-white rounded-full text-xs font-bold text-left hover:bg-ink transition-colors">{a.label}</button>
                        ))}
                      </div>
                    )}
                    {m.offline && <p className="ml-11 text-[11px] text-muted">Answered from this site's text, without the AI model.</p>}

                    {m.role === "model" && m.suggestions && i === messages.length - 1 && !isLoading && (
                      <div className="flex flex-wrap gap-2 ml-11">
                        {m.suggestions.map((suggestion, idx) => (
                          <motion.button
                            key={idx}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 * idx }}
                            onClick={() => handleSend(suggestion)}
                            className="px-4 py-2 bg-bg border border-line/10 rounded-full text-[10px] font-bold uppercase tracking-widest text-ink/60 hover:bg-ink hover:text-white hover:border-ink transition-all"
                          >
                            {suggestion}
                          </motion.button>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 bg-bg text-ink rounded-full flex items-center justify-center border border-line/5">
                      <Bot className="w-4 h-4" />
                    </div>
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-bg px-4 py-3 rounded-2xl rounded-tl-none border border-line/5 flex items-center gap-3"
                    >
                      <div className="flex gap-1">
                        {[0, 1, 2].map((dot) => (
                          <motion.div
                            key={dot}
                            animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                            transition={{ duration: 1, repeat: Infinity, delay: dot * 0.2 }}
                            className="w-1 h-1 bg-ink/40 rounded-full"
                          />
                        ))}
                      </div>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-ink/40">Thinking</span>
                    </motion.div>
                  </div>
                </div>
              )}

              {isGenerating && !isTyping && (
                <div className="flex justify-center py-2">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-[9px] uppercase tracking-[0.2em] font-bold text-accent/60 flex items-center gap-2"
                  >
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Generating Response
                  </motion.div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-6 border-t border-line/5">
              <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="relative">
                <textarea
                  rows={askingJob ? 6 : 1}
                  value={input}
                  maxLength={6000}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !askingJob && !e.nativeEvent.isComposing) { e.preventDefault(); handleSend(); }
                  }}
                  aria-label={askingJob ? "Job description" : "Your question"}
                  placeholder={askingJob ? "Paste the job description here" : "Ask Laura anything about Akhil..."}
                  className="block w-full resize-none bg-bg border border-line/10 rounded-xl py-4 pl-6 pr-14 text-sm focus:border-ink outline-none transition-all font-sans"
                />
                <button
                  type="submit"
                  aria-label="Send"
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 bottom-1.5 w-10 h-10 bg-ink text-white rounded-lg flex items-center justify-center hover:bg-ink/90 transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
