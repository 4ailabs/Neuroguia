import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, Activity, Wind, Heart, Volume2, Square } from 'lucide-react';
import { Message, UserProfile } from '../types';
import { getGeminiResponse } from '../services/geminiService';
import { saveChatHistory } from '../services/storageService';

interface ChatInterfaceProps {
  user: UserProfile;
  initialMessages: Message[];
  onTriggerExercise: (type: string) => void;
  onViewResources: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
  user, 
  initialMessages, 
  onTriggerExercise,
  onViewResources 
}) => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
    saveChatHistory(messages);
  }, [messages]);

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const handleSpeak = (text: string, id: string) => {
    if (!('speechSynthesis' in window)) return;
    
    const synth = window.speechSynthesis;

    if (speakingId === id) {
      synth.cancel();
      setSpeakingId(null);
      return;
    }

    synth.cancel(); // Stop any currently playing audio

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 1.0;

    // Try to select a better Spanish voice if available
    const voices = synth.getVoices();
    const spanishVoice = voices.find(v => 
      (v.lang.startsWith('es') && v.name.includes('Google')) || 
      v.lang.startsWith('es')
    );
    if (spanishVoice) {
      utterance.voice = spanishVoice;
    }

    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(id);
    synth.speak(utterance);
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    const newUserMsg: Message = {
      id: Date.now().toString(),
      text: inputText,
      sender: 'user',
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, newUserMsg]);
    setInputText('');
    setIsTyping(true);

    // Simple keyword detection for immediate intervention (Pre-LLM)
    const lowerText = newUserMsg.text.toLowerCase();
    if (lowerText.includes('panico') || lowerText.includes('ansiedad') || lowerText.includes('respirar')) {
        // We let the AI handle the text response, but we might hint UI actions in a real app
    }

    try {
      const responseText = await getGeminiResponse(newUserMsg.text, messages, user);
      
      const newAiMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: responseText,
        sender: 'ai',
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, newAiMsg]);
    } catch (error) {
      console.error("Error getting AI response", error);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full bg-neuro-bg relative">
      {/* Quick Actions Header/Bar */}
      <div className="bg-white/80 backdrop-blur-md p-2 border-b border-neuro-bubbleUser sticky top-0 z-10 flex justify-around shadow-sm">
        <button 
            onClick={() => onTriggerExercise('breathing')}
            className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-neuro-bubbleUser transition-colors text-neuro-muted hover:text-neuro-primary"
        >
            <Wind size={20} />
            <span className="text-xs font-medium">Respirar</span>
        </button>
        <button 
            onClick={() => onTriggerExercise('grounding')}
            className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-neuro-bubbleUser transition-colors text-neuro-muted hover:text-neuro-primary"
        >
            <Activity size={20} />
            <span className="text-xs font-medium">Calmar</span>
        </button>
        <button 
            onClick={onViewResources}
            className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-neuro-bubbleUser transition-colors text-neuro-muted hover:text-neuro-primary"
        >
            <Heart size={20} />
            <span className="text-xs font-medium">Recursos</span>
        </button>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] md:max-w-[70%] p-4 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed whitespace-pre-wrap
                ${msg.sender === 'user' 
                  ? 'bg-neuro-bubbleUser text-neuro-text rounded-tr-none border border-blue-50' 
                  : 'bg-white text-neuro-text rounded-tl-none border border-gray-100'
                }`}
            >
               {msg.sender === 'ai' && (
                   <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-100 opacity-70">
                       <div className="flex items-center gap-2">
                           <div className="w-5 h-5 rounded-full bg-gradient-to-r from-orange-200 to-rose-200 flex items-center justify-center text-[10px]">NG</div>
                           <span className="text-xs font-semibold text-gray-500">NeuroGuía</span>
                       </div>
                       <button 
                           onClick={() => handleSpeak(msg.text, msg.id)}
                           className="text-neuro-muted hover:text-neuro-primary transition-colors p-1 rounded-full hover:bg-gray-100"
                           title={speakingId === msg.id ? "Detener lectura" : "Escuchar respuesta"}
                       >
                           {speakingId === msg.id ? <Square size={14} fill="currentColor" /> : <Volume2 size={14} />}
                       </button>
                   </div>
               )}
              {msg.text}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-gray-100 shadow-sm flex gap-2 items-center">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-100">
        <div className="flex items-end gap-2 max-w-4xl mx-auto">
          <button className="p-3 text-neuro-muted hover:bg-gray-100 rounded-full transition-colors hidden sm:block">
            <Mic size={24} />
          </button>
          <div className="flex-1 bg-neuro-bg rounded-2xl border border-gray-200 focus-within:border-neuro-primary focus-within:ring-1 focus-within:ring-neuro-primary transition-all p-2 flex items-center">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Cuéntame cómo estás..."
              className="w-full bg-transparent border-none focus:ring-0 resize-none max-h-32 text-neuro-text placeholder-gray-400"
              rows={1}
              style={{ minHeight: '44px' }}
            />
          </div>
          <button 
            onClick={handleSendMessage}
            disabled={!inputText.trim() || isTyping}
            className="p-3 bg-neuro-primary text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md transform active:scale-95"
          >
            <Send size={24} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;