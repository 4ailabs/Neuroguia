import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, Activity, Wind, Heart, Volume2, Square, AudioLines, PhoneOff } from 'lucide-react';
import { Message, UserProfile } from '../types';
import { getGeminiResponse, NeuroGuiaLiveSession } from '../services/geminiService';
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
  const [isLiveActive, setIsLiveActive] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const liveSessionRef = useRef<NeuroGuiaLiveSession | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
    saveChatHistory(messages);
  }, [messages]);

  // Cleanup speech synthesis and live session on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      if (liveSessionRef.current) {
          liveSessionRef.current.disconnect();
      }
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

  const toggleLiveSession = async () => {
    if (isLiveActive) {
      liveSessionRef.current?.disconnect();
      liveSessionRef.current = null;
      // Note: State update handled by callback in constructor
    } else {
      // Stop TTS if running
      window.speechSynthesis.cancel();
      setSpeakingId(null);

      liveSessionRef.current = new NeuroGuiaLiveSession(
        user,
        (isActive) => setIsLiveActive(isActive),
        (err) => alert(err)
      );
      await liveSessionRef.current.connect();
    }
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
      
      {/* Live Voice Overlay */}
      {isLiveActive && (
          <div className="absolute inset-0 z-40 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in">
              <div className="relative w-48 h-48 mb-8 flex items-center justify-center">
                   <div className="absolute inset-0 bg-neuro-primary/20 rounded-full animate-pulse-slow"></div>
                   <div className="absolute inset-4 bg-neuro-primary/10 rounded-full animate-ping opacity-20"></div>
                   <div className="w-32 h-32 bg-gradient-to-tr from-neuro-primary to-indigo-400 rounded-full flex items-center justify-center shadow-xl z-10">
                       <AudioLines size={48} className="text-white animate-pulse" />
                   </div>
              </div>
              <h2 className="text-2xl font-bold text-neuro-text mb-2">Escuchando...</h2>
              <p className="text-neuro-muted mb-8">Habla naturalmente con NeuroGuía</p>
              
              <button 
                onClick={toggleLiveSession}
                className="flex items-center gap-2 px-6 py-3 bg-red-100 text-red-600 rounded-full font-medium hover:bg-red-200 transition-colors"
              >
                <PhoneOff size={20} />
                <span>Terminar llamada</span>
              </button>
          </div>
      )}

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
          {/* Live Voice Button */}
          <button 
            onClick={toggleLiveSession}
            className={`p-3 rounded-full transition-all shadow-sm ${
                isLiveActive 
                ? 'bg-red-50 text-red-500 animate-pulse' 
                : 'text-neuro-primary bg-indigo-50 hover:bg-indigo-100'
            }`}
            title="Iniciar sesión de voz en vivo"
          >
            <AudioLines size={24} />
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