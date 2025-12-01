import React, { useState, useEffect } from 'react';
import { UserProfile, AppState, Message } from './types';
import { saveUser, getUser, getChatHistory, clearData } from './services/storageService';
import Onboarding from './components/Onboarding';
import ChatInterface from './components/ChatInterface';
import ExerciseModal from './components/ExerciseModal';
import { Menu, LogOut, Heart, BarChart } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [appState, setAppState] = useState<AppState>({
    currentView: 'onboarding',
    isExerciseActive: false,
    activeExercise: null
  });
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    // Load data on mount
    const loadedUser = getUser();
    const loadedHistory = getChatHistory();
    
    if (loadedUser && loadedUser.completedOnboarding) {
      setUser(loadedUser);
      setMessages(loadedHistory.length > 0 ? loadedHistory : [
          {
              id: 'welcome',
              sender: 'ai',
              text: `Hola ${loadedUser.name} 👋. Qué bueno verte. ¿Cómo está tu sistema nervioso hoy?`,
              timestamp: Date.now()
          }
      ]);
      setAppState(prev => ({ ...prev, currentView: 'chat' }));
    }
  }, []);

  const handleOnboardingComplete = (newUser: UserProfile) => {
    setUser(newUser);
    saveUser(newUser);
    setMessages([
      {
        id: 'init',
        text: `¡Bienvenido/a ${newUser.name}! Estoy listo para acompañarte. ¿Cómo te sientes en este momento?`,
        sender: 'ai',
        timestamp: Date.now()
      }
    ]);
    setAppState(prev => ({ ...prev, currentView: 'chat' }));
  };

  const handleTriggerExercise = (type: string) => {
    setAppState(prev => ({ ...prev, isExerciseActive: true, activeExercise: type }));
  };

  const handleCloseExercise = () => {
    setAppState(prev => ({ ...prev, isExerciseActive: false, activeExercise: null }));
  };

  const handleReset = () => {
      if(confirm('¿Estás seguro de borrar tus datos? Esto reiniciará la app.')) {
          clearData();
          window.location.reload();
      }
  };

  // Rendering logic
  if (!user || appState.currentView === 'onboarding') {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="flex flex-col h-screen w-full max-w-md mx-auto bg-white shadow-2xl relative overflow-hidden">
      
      {/* Sidebar / Menu Overlay */}
      {isMenuOpen && (
          <div className="absolute inset-0 z-30 bg-neuro-text/50 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)}>
              <div className="absolute top-0 left-0 w-64 h-full bg-white shadow-xl p-6 flex flex-col" onClick={e => e.stopPropagation()}>
                  <div className="mb-8">
                      <h2 className="text-2xl font-bold text-neuro-primary">NeuroGuía</h2>
                      <p className="text-sm text-gray-500">Tu co-regulador de bolsillo</p>
                  </div>
                  
                  <nav className="space-y-4 flex-1">
                      <button className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-neuro-bubbleUser text-neuro-text">
                          <BarChart size={20} /> Mi Progreso
                      </button>
                      <button className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-neuro-bubbleUser text-neuro-text">
                          <Heart size={20} /> Mis Recursos
                      </button>
                  </nav>

                  <div className="pt-6 border-t border-gray-100">
                      <button onClick={handleReset} className="flex items-center gap-3 w-full p-3 rounded-lg text-red-500 hover:bg-red-50">
                          <LogOut size={20} /> Reiniciar App
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* Main Header */}
      <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-4 sticky top-0 z-20">
        <div className="flex items-center gap-3">
            <button onClick={() => setIsMenuOpen(true)} className="p-2 hover:bg-gray-100 rounded-full">
                <Menu size={24} className="text-neuro-text" />
            </button>
            <div className="flex flex-col">
                <span className="font-bold text-lg text-neuro-text">NeuroGuía</span>
                <span className="text-[10px] uppercase tracking-wider text-green-500 font-bold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Disponible
                </span>
            </div>
        </div>
        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-100 to-purple-100 flex items-center justify-center text-xs font-bold text-neuro-primary">
            {user.name.charAt(0)}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative">
        <ChatInterface 
          user={user} 
          initialMessages={messages}
          onTriggerExercise={handleTriggerExercise}
          onViewResources={() => {}}
        />
        
        {/* Exercise Modal Overlay */}
        {appState.isExerciseActive && appState.activeExercise && (
          <ExerciseModal 
            type={appState.activeExercise} 
            onClose={handleCloseExercise} 
          />
        )}
      </main>
    </div>
  );
};

export default App;
