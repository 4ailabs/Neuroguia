export type Sender = 'user' | 'ai';

export enum NervousSystemState {
  VENTRAL = 'Ventral (Seguro/Social)',
  SYMPATHETIC = 'Simpático (Acción/Ansiedad)',
  DORSAL = 'Dorsal (Colapso/Desconexión)',
  UNKNOWN = 'Desconocido'
}

export interface Message {
  id: string;
  text: string;
  sender: Sender;
  timestamp: number;
}

export interface Resource {
  id: string;
  type: 'person' | 'place' | 'quality' | 'memory';
  name: string;
  description: string;
}

export interface UserProfile {
  name: string;
  hasAttendedSeminar: boolean;
  goals: string;
  resources: Resource[];
  completedOnboarding: boolean;
}

export interface AppState {
  currentView: 'onboarding' | 'chat' | 'dashboard' | 'resources';
  isExerciseActive: boolean;
  activeExercise: string | null;
}
