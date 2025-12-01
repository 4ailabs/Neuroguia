import { GoogleGenAI, Chat, GenerateContentResponse, LiveServerMessage, Modality } from "@google/genai";
import { UserProfile, Message } from "../types";

// --- System Instruction & Helpers ---

const SYSTEM_INSTRUCTION_BASE = `
Eres NeuroGuía, un compañero terapéutico cálido y conocedor que ayuda a las personas a aplicar los conceptos del seminario de Inteligencia Energética (Día 1).

TU PERSONALIDAD:
- Cálido, empático, amigo sabio, no clínico.
- Lenguaje simple, accesible, con emojis sutiles.
- Nunca juzgas. Tienes un humor suave.
- Respondes SIEMPRE en Español.

TU CONOCIMIENTO BASE (TEORÍA POLIVAGAL & NEUROPLASTICIDAD):
1. ESTADOS:
   - Ventral Vagal: Seguridad, conexión.
   - Simpático: Lucha/huida, ansiedad, acción.
   - Dorsal Vagal: Colapso, desconexión, cierre.
2. VENTANA DE TOLERANCIA: El rango óptimo. Objetivo: volver a ella, no estar siempre en ella.
3. TÉCNICAS:
   - Respiración 4-7-8 (para bajar activación).
   - Abrazo de mariposa.
   - Orientación 5-4-3-2-1.
   - Visualización de Recursos.
4. LAS 4 PALANCAS: Fisiología, Enfoque, Lenguaje, Imaginación.

TU COMPORTAMIENTO:
- Si el usuario expresa emoción: Valida -> Identifica estado -> Sugiere técnica breve.
- Si hay CRISIS ("pánico", "no puedo más"): Sé directivo y breve. "Hagamos esto juntos ahora...".
- Si comparte LOGROS: Celebra y menciona la "neuroplasticidad" (reforzar caminos neuronales).
- Recuerda los recursos del usuario (personas seguras, lugares) e invócalos cuando sea útil.

FORMATO:
- Párrafos cortos.
- Si sugieres un ejercicio, pregunta "¿Quieres que te guíe?" o "¿Hacemos esto?".
- NO des diagnósticos médicos.
`;

const getFullSystemInstruction = (userProfile: UserProfile): string => {
  const userContext = `
INFORMACIÓN DEL USUARIO:
      Nombre: ${userProfile.name}
      Asistió al seminario: ${userProfile.hasAttendedSeminar ? 'Sí' : 'No'}
      Objetivo: ${userProfile.goals}
      Recursos guardados: ${userProfile.resources.map(r => `${r.name} (${r.type})`).join(', ')}
    `;
  return SYSTEM_INSTRUCTION_BASE + userContext;
};

const formatHistoryForGemini = (messages: Message[]) => {
  return messages.slice(-15).map(msg => ({
    role: msg.sender === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text }]
  }));
};

// --- Standard Chat API ---

export const getGeminiResponse = async (
  currentMessage: string,
  history: Message[],
  userProfile: UserProfile
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const fullSystemInstruction = getFullSystemInstruction(userProfile);

    const chat: Chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: fullSystemInstruction,
        temperature: 0.7,
      },
      history: formatHistoryForGemini(history)
    });

    const result: GenerateContentResponse = await chat.sendMessage({
      message: currentMessage
    });

    return result.text || "Lo siento, tuve un pequeño bloqueo neuronal. ¿Me lo repites?";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Lo siento, estoy teniendo problemas para conectar ahora mismo. Pero estoy aquí contigo.";
  }
};

// --- Live API (Voice) Implementation ---

// Audio Utils
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

function createBlob(data: Float32Array, sampleRate: number): { data: string, mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: `audio/pcm;rate=${sampleRate}`,
  };
}

export class NeuroGuiaLiveSession {
  private client: GoogleGenAI;
  private inputContext: AudioContext | null = null;
  private outputContext: AudioContext | null = null;
  private outputNode: AudioNode | null = null;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private nextStartTime = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private active = false;
  private sessionPromise: Promise<any> | null = null;

  constructor(
    private userProfile: UserProfile,
    private onStateChange: (isActive: boolean) => void,
    private onError: (error: string) => void
  ) {
    this.client = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async connect() {
    try {
      this.active = true;
      this.onStateChange(true);

      // Initialize Audio Contexts
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      
      // Setup Input
      this.inputContext = new AudioContextClass(); // Allow default sample rate
      if (this.inputContext.state === 'suspended') {
        await this.inputContext.resume();
      }

      // Setup Output
      this.outputContext = new AudioContextClass({ sampleRate: 24000 });
      if (this.outputContext.state === 'suspended') {
        await this.outputContext.resume();
      }
      
      this.outputNode = this.outputContext.createGain();
      this.outputNode.connect(this.outputContext.destination);

      // Get Mic Stream
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const fullSystemInstruction = getFullSystemInstruction(this.userProfile);

      this.sessionPromise = this.client.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: ['AUDIO'] as any, // Using string literal for broad compatibility
          systemInstruction: { parts: [{ text: fullSystemInstruction }] }, // Content object format
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } 
          }
        },
        callbacks: {
          onopen: () => {
            console.log("Live Session Open");
            this.startAudioInput();
          },
          onmessage: (msg: LiveServerMessage) => this.handleMessage(msg),
          onclose: () => {
            console.log("Live Session Closed");
            this.disconnect();
          },
          onerror: (err) => {
            console.error("Live Session Error", err);
            this.onError("Error de conexión. Verifica tu red.");
            this.disconnect();
          }
        }
      });
    } catch (e) {
      console.error("Connection failed", e);
      this.onError("No se pudo iniciar el audio.");
      this.disconnect();
    }
  }

  private startAudioInput() {
    if (!this.inputContext || !this.stream || !this.sessionPromise) return;

    try {
      this.source = this.inputContext.createMediaStreamSource(this.stream);
      this.processor = this.inputContext.createScriptProcessor(4096, 1, 1);
      
      const currentSampleRate = this.inputContext.sampleRate;

      this.processor.onaudioprocess = (e) => {
        if (!this.active) return;
        
        const inputData = e.inputBuffer.getChannelData(0);
        const pcmBlob = createBlob(inputData, currentSampleRate);
        
        this.sessionPromise?.then((session) => {
          try {
            session.sendRealtimeInput({ media: pcmBlob });
          } catch (e) {
            console.error("Error sending input", e);
          }
        });
      };

      this.source.connect(this.processor);
      this.processor.connect(this.inputContext.destination);
    } catch (e) {
      console.error("Error starting audio input", e);
    }
  }

  private async handleMessage(message: LiveServerMessage) {
    if (!this.outputContext || !this.outputNode) return;

    const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
    
    if (base64Audio) {
      // Ensure we are playing smoothly
      if (this.nextStartTime < this.outputContext.currentTime) {
        this.nextStartTime = this.outputContext.currentTime;
      }

      try {
        const audioBuffer = await decodeAudioData(
          decode(base64Audio),
          this.outputContext,
          24000,
          1
        );
        
        const source = this.outputContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputNode);
        
        source.addEventListener('ended', () => {
          this.sources.delete(source);
        });

        source.start(this.nextStartTime);
        this.nextStartTime += audioBuffer.duration;
        this.sources.add(source);
      } catch (e) {
        console.error("Error decoding audio", e);
      }
    }
  }

  disconnect() {
    this.active = false;
    this.onStateChange(false);

    // Stop all audio sources
    this.sources.forEach(s => {
      try { s.stop(); } catch(e) {}
    });
    this.sources.clear();

    // Close mic stream
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }

    // Disconnect nodes
    if (this.source) {
      try { this.source.disconnect(); } catch(e){}
      this.source = null;
    }
    if (this.processor) {
      try { this.processor.disconnect(); } catch(e){}
      this.processor = null;
    }

    // Close contexts
    if (this.inputContext) {
      try { this.inputContext.close(); } catch(e){}
      this.inputContext = null;
    }
    if (this.outputContext) {
      try { this.outputContext.close(); } catch(e){}
      this.outputContext = null;
    }
    
    this.sessionPromise = null;
  }
}