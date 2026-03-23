import { useState, useRef, useEffect } from 'react';
import { Send, ChevronDown, FileText, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { supabase } from '../lib/supabase';

interface Message {
  id: string;
  type: 'user' | 'bot';
  content: string;
  role: string;
  citations?: string[];
}

export const Chat = ({ role, onRoleChange }: { role: string, onRoleChange: (r: string) => void }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user));
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      role
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      const response = await axios.post(
        `http://localhost:8000/chat/${role}?query=${encodeURIComponent(input)}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: response.data.response,
        role,
        citations: [`source_${role}_report.pdf`, `policies_${role}.xlsx`]
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error: any) {
      console.error('Chat Error:', error);
      const errorMsg = error.response?.status === 401 
        ? 'Unauthorized: Session expired or invalid token.' 
        : error.response?.status === 403 
        ? (error.response?.data?.detail || `Access Denied: Your account doesn't have the '${role}' role.`)
        : 'I encountered an error retrieving data. Please ensure the backend is active.';

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: errorMsg,
        role
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const suggestions = [
    "What is our cash runway at current burn rate?",
    "Show budget variance for October",
    "Top 5 overdue invoices above $10k",
    "Marketing spend vs plan this quarter"
  ];

  return (
    <div className="flex flex-col h-full w-full relative">
      <header className="h-16 flex items-center justify-between px-8 border-b border-[#3d3d3d] bg-[#262626]">
        <h2 className="text-base font-bold text-white">
          {messages.length > 0 ? messages[0].content.slice(0, 40) + '...' : 'New Conversation'}
        </h2>
        <div className="flex items-center space-x-4">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">Preview role:</span>
          <div className="relative">
            <select 
              value={role}
              onChange={(e) => onRoleChange(e.target.value)}
              className="appearance-none bg-[#333333] border border-[#3d3d3d] text-white text-xs font-bold rounded-md px-3 py-1.5 pr-8 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
            >
              <option value="finance">Finance</option>
              <option value="hr">HR</option>
              <option value="marketing">Marketing</option>
            </select>
            <ChevronDown className="absolute right-2 top-2 w-3.5 h-3.5 text-neutral-400 pointer-events-none" />
          </div>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-8 scrollbar-hide">
        {messages.length === 0 && (
          <div className="max-w-3xl mx-auto space-y-10 pt-16">
            <div className="text-center space-y-3">
              <h1 className="text-3xl font-bold text-white">Good morning, {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Santhosh'}</h1>
              <p className="text-sm text-neutral-400 font-medium">
                You have access to <span className="text-neutral-300">{role}</span> reports, budgets, and operational spend.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 max-w-xl mx-auto">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => { setInput(s); }} className="suggestion-card">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        
        <div className="max-w-3xl mx-auto w-full">
          <AnimatePresence mode="popLayout">
            {messages.map((message) => (
              <motion.div 
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex mb-6 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex items-start max-w-[85%] ${message.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-black ${
                    message.type === 'bot' ? 'bg-white text-neutral-900 mr-3' : 'bg-indigo-600 text-white ml-3'
                  }`}>
                    {message.type === 'bot' ? 'A' : (user?.user_metadata?.full_name || 'SR').split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                  </div>
                  
                  <div className="flex flex-col">
                    <div className={`px-5 py-4 rounded-xl ${
                      message.type === 'user' ? 'atliq-bubble-user text-white' : 'atliq-bubble-bot text-neutral-100'
                    }`}>
                      <p className="text-[14px] leading-relaxed font-medium">{message.content}</p>
                    </div>
                    
                    {message.type === 'bot' && message.citations && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {message.citations.map((c, i) => (
                          <div key={i} className="citation-pill">
                            <FileText className="w-3 h-3 mr-1.5 opacity-40" />
                            {c} <span className="mx-1 opacity-30">.</span> p4
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
            {isLoading && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center space-x-2 text-neutral-500 font-bold ml-11 mb-6 text-[11px] uppercase tracking-widest"
              >
                 <Loader2 className="w-3.5 h-3.5 animate-spin" />
                 <span>Generating Insight...</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="p-6 bg-[#262626]">
        <div className="max-w-3xl mx-auto relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about your company data..."
            className="w-full bg-[#333333] border border-[#3d3d3d] rounded-xl py-4 pl-6 pr-20 focus:outline-none focus:ring-1 focus:ring-neutral-500 transition-all text-white placeholder:text-neutral-600 text-sm font-medium"
          />
          <div className="absolute right-2 top-2 flex items-center space-x-1">
            <button onClick={handleSend} disabled={isLoading || !input.trim()} className="p-2 text-neutral-400 hover:text-white transition-colors">
              <Send className="w-5 h-5" />
            </button>
            <div className="w-8 h-8 bg-[#3d3d3d] rounded-lg border border-[#4d4d4d]"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;
