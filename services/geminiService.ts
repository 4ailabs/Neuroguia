import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { UserProfile, Message } from "../types";

// Helper to format history for Gemini
const formatHistoryForGemini = (messages: Message[]) => {
  // Take last 15 messages to keep context but respect token limits
  return messages.slice(-15).map(msg => ({
    role: msg.sender === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text }]
  }));
};

const SYSTEM_INSTRUCTION = `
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

INFORMACIÓN DEL USUARIO:
`;

export const getGeminiResponse = async (
  currentMessage: string,
  history: Message[],
  userProfile: UserProfile
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Construct dynamic system prompt with user details
    const userContext = `
      Nombre: ${userProfile.name}
      Asistió al seminario: ${userProfile.hasAttendedSeminar ? 'Sí' : 'No'}
      Objetivo: ${userProfile.goals}
      Recursos guardados: ${userProfile.resources.map(r => `${r.name} (${r.type})`).join(', ')}
    `;

    const fullSystemInstruction = SYSTEM_INSTRUCTION + userContext;

    const chat: Chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: fullSystemInstruction,
        temperature: 0.7, // Warm and creative but consistent
      },
      history: formatHistoryForGemini(history)
    });

    const result: GenerateContentResponse = await chat.sendMessage({
      message: currentMessage
    });

    return result.text || "Lo siento, tuve un pequeño bloqueo neuronal. ¿Me lo repites?";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Lo siento, estoy teniendo problemas para conectar ahora mismo. Pero estoy aquí contigo. ¿Intentamos respirar juntos?";
  }
};
