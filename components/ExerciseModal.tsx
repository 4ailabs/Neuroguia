import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface ExerciseModalProps {
  type: string;
  onClose: () => void;
}

const ExerciseModal: React.FC<ExerciseModalProps> = ({ type, onClose }) => {
  const [step, setStep] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [instruction, setInstruction] = useState('');

  // Breathing 4-7-8 Logic
  useEffect(() => {
    if (type !== 'breathing') return;

    let interval: any;
    const cycle = async () => {
      // Inhale 4s
      setInstruction('Inhala suavemente por la nariz...');
      setTimeLeft(4);
      await new Promise(r => setTimeout(r, 4000));
      
      // Hold 7s
      setInstruction('Retén el aire...');
      setTimeLeft(7);
      await new Promise(r => setTimeout(r, 7000));
      
      // Exhale 8s
      setInstruction('Exhala con fuerza por la boca (sonido whoosh)...');
      setTimeLeft(8);
      await new Promise(r => setTimeout(r, 8000));
      
      // Loop
      cycle();
    };

    cycle();

    // Timer countdown effect for visual feedback
    const timerInterval = setInterval(() => {
        setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => {
      clearInterval(timerInterval);
      // We can't easily cancel the promises in the cycle, but component unmount handles UI cleanup
    };
  }, [type]);

  const renderContent = () => {
    switch (type) {
      case 'breathing':
        return (
          <div className="flex flex-col items-center justify-center h-full">
            <h2 className="text-2xl font-bold text-neuro-text mb-8">Respiración 4-7-8</h2>
            
            {/* Animation Circle */}
            <div className="relative flex items-center justify-center w-64 h-64 mb-8">
               {/* Outer ring */}
               <div className={`absolute w-full h-full rounded-full border-4 border-neuro-secondary opacity-30 ${instruction.includes('Inhala') ? 'scale-100 transition-transform duration-[4000ms] ease-out' : instruction.includes('Retén') ? 'scale-110 transition-transform duration-[7000ms]' : 'scale-75 transition-transform duration-[8000ms] ease-in'}`}></div>
               
               {/* Inner circle - Animated */}
               <div className={`w-48 h-48 rounded-full bg-gradient-to-br from-neuro-bubbleUser to-neuro-bubbleAi shadow-lg flex items-center justify-center transition-all duration-1000 
                  ${instruction.includes('Inhala') ? 'scale-110 duration-[4000ms]' : ''} 
                  ${instruction.includes('Retén') ? 'scale-125 duration-[100ms]' : ''} 
                  ${instruction.includes('Exhala') ? 'scale-75 duration-[8000ms]' : ''}
               `}>
                 <span className="text-4xl font-bold text-neuro-primary">{timeLeft}</span>
               </div>
            </div>

            <p className="text-xl text-center font-medium text-neuro-text px-4 animate-fade-in">
              {instruction}
            </p>
          </div>
        );
      
      case 'grounding':
        return (
           <div className="flex flex-col items-center justify-center h-full p-6 text-center">
             <h2 className="text-2xl font-bold text-neuro-text mb-4">Orientación 5-4-3-2-1</h2>
             <p className="mb-6">Usa tus sentidos para volver al presente.</p>
             <div className="space-y-4 w-full max-w-md">
                <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-100">
                    <span className="font-bold text-neuro-primary">👀 5</span> Cosas que puedes ver
                </div>
                <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-100">
                    <span className="font-bold text-neuro-primary">✋ 4</span> Cosas que puedes tocar
                </div>
                 <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-100">
                    <span className="font-bold text-neuro-primary">👂 3</span> Cosas que puedes oír
                </div>
             </div>
             <p className="mt-8 text-sm text-gray-500">Tómate tu tiempo en cada una.</p>
           </div>
        );

      default:
        return <div className="text-center">Ejercicio no encontrado</div>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neuro-bg/95 backdrop-blur-sm p-4">
      <button 
        onClick={onClose}
        className="absolute top-6 right-6 p-2 rounded-full bg-white shadow-md hover:bg-gray-100 text-gray-500"
      >
        <X size={24} />
      </button>
      
      <div className="w-full max-w-lg h-3/4 bg-white rounded-3xl shadow-2xl overflow-hidden relative border border-neuro-bubbleUser">
        {renderContent()}
        
        <div className="absolute bottom-6 w-full flex justify-center">
            <button 
                onClick={onClose}
                className="text-neuro-muted text-sm hover:text-neuro-primary underline"
            >
                Terminar ejercicio
            </button>
        </div>
      </div>
    </div>
  );
};

export default ExerciseModal;
