import React, { useState } from 'react';
import { UserProfile, Resource } from '../types';
import { ArrowRight, Check } from 'lucide-react';

interface OnboardingProps {
  onComplete: (user: UserProfile) => void;
}

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [attended, setAttended] = useState<boolean | null>(null);
  const [goals, setGoals] = useState('');
  const [resourceName, setResourceName] = useState('');
  const [resourceType, setResourceType] = useState<Resource['type']>('person');

  const handleNext = () => setStep(s => s + 1);

  const handleComplete = () => {
    const newUser: UserProfile = {
      name,
      hasAttendedSeminar: attended === true,
      goals,
      resources: resourceName ? [{
          id: Date.now().toString(),
          name: resourceName,
          type: resourceType,
          description: 'Recurso inicial'
      }] : [],
      completedOnboarding: true
    };
    onComplete(newUser);
  };

  return (
    <div className="min-h-screen bg-neuro-bg flex flex-col items-center justify-center p-6 text-neuro-text">
      
      {/* Progress Bar */}
      <div className="fixed top-0 left-0 w-full h-1 bg-gray-200">
        <div 
            className="h-full bg-neuro-primary transition-all duration-500"
            style={{ width: `${(step / 4) * 100}%` }}
        />
      </div>

      <div className="max-w-md w-full space-y-8 animate-fade-in">
        
        {/* Step 1: Welcome & Name */}
        {step === 1 && (
          <div className="space-y-6 text-center">
            <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-orange-200 to-rose-300 flex items-center justify-center text-3xl shadow-lg">
              👋
            </div>
            <h1 className="text-3xl font-bold">Hola, soy NeuroGuía</h1>
            <p className="text-lg text-neuro-muted">
              Voy a ser tu compañero para aplicar lo que aprendiste sobre tu sistema nervioso.
            </p>
            <div className="pt-4">
              <label className="block text-left text-sm font-medium mb-2 ml-1">¿Cómo te llamas?</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-4 rounded-xl border border-gray-200 focus:border-neuro-primary focus:ring-1 focus:ring-neuro-primary outline-none text-lg"
                placeholder="Tu nombre"
                autoFocus
              />
            </div>
            <button 
              onClick={handleNext}
              disabled={!name}
              className="w-full py-4 bg-neuro-primary text-white rounded-xl font-semibold shadow-lg hover:bg-indigo-700 disabled:opacity-50 transition-all"
            >
              Continuar
            </button>
          </div>
        )}

        {/* Step 2: Seminar Context */}
        {step === 2 && (
          <div className="space-y-6 text-center">
            <h2 className="text-2xl font-bold">Mucho gusto, {name} 😊</h2>
            <p className="text-neuro-muted">
              Para adaptarme mejor a ti:
            </p>
            <div className="grid gap-4 pt-4">
              <button 
                onClick={() => { setAttended(true); handleNext(); }}
                className="p-6 bg-white border-2 border-transparent hover:border-neuro-primary hover:bg-neuro-bubbleUser rounded-xl shadow-sm transition-all text-left group"
              >
                <span className="block font-semibold text-lg group-hover:text-neuro-primary">Ya asistí al Día 1</span>
                <span className="text-sm text-gray-500">Conozco la teoría polivagal y las técnicas.</span>
              </button>
              <button 
                onClick={() => { setAttended(false); handleNext(); }}
                className="p-6 bg-white border-2 border-transparent hover:border-neuro-primary hover:bg-neuro-bubbleUser rounded-xl shadow-sm transition-all text-left group"
              >
                <span className="block font-semibold text-lg group-hover:text-neuro-primary">Me estoy preparando</span>
                <span className="text-sm text-gray-500">Apenas voy a aprender sobre esto.</span>
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Initial Resource */}
        {step === 3 && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-center">Tus Recursos ⚓</h2>
            <p className="text-neuro-muted text-center">
              {attended 
                ? "Dime algo que te ayude a volver a la calma (una persona, lugar, o cualidad)." 
                : "¿Hay alguien o algo que te haga sentir seguro/a?"}
            </p>
            
            <div className="flex gap-2 justify-center pb-2">
                {(['person', 'place', 'memory'] as const).map(t => (
                    <button 
                        key={t}
                        onClick={() => setResourceType(t)}
                        className={`px-3 py-1 rounded-full text-sm capitalize ${resourceType === t ? 'bg-neuro-primary text-white' : 'bg-white border text-gray-500'}`}
                    >
                        {t === 'person' ? 'Persona' : t === 'place' ? 'Lugar' : 'Recuerdo'}
                    </button>
                ))}
            </div>

            <input 
              type="text" 
              value={resourceName}
              onChange={(e) => setResourceName(e.target.value)}
              className="w-full p-4 rounded-xl border border-gray-200 focus:border-neuro-primary outline-none"
              placeholder={`Ej: ${resourceType === 'person' ? 'Mi abuela' : 'La playa'}`}
            />
             <div className="flex justify-between items-center pt-4">
                 <button onClick={handleNext} className="text-gray-400 text-sm hover:text-gray-600">Omitir por ahora</button>
                 <button 
                  onClick={handleNext}
                  disabled={!resourceName}
                  className="px-8 py-3 bg-neuro-primary text-white rounded-xl font-semibold shadow-md disabled:opacity-50"
                >
                  <ArrowRight />
                </button>
             </div>
          </div>
        )}

        {/* Step 4: Intention */}
        {step === 4 && (
          <div className="space-y-6 text-center">
            <h2 className="text-2xl font-bold">Último paso</h2>
            <p className="text-neuro-muted">
              ¿Hay algún patrón específico que quieras cambiar o trabajar?
            </p>
            <textarea 
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              className="w-full p-4 rounded-xl border border-gray-200 focus:border-neuro-primary outline-none h-32 resize-none"
              placeholder="Ej: Quiero dejar de reaccionar con enojo en el trabajo, o quiero manejar mejor mi ansiedad social..."
            />
            <button 
              onClick={handleComplete}
              className="w-full py-4 bg-neuro-secondary text-white rounded-xl font-semibold shadow-lg hover:bg-emerald-600 transition-all flex items-center justify-center gap-2"
            >
              <span>Comenzar mi viaje</span>
              <Check size={20} />
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default Onboarding;
