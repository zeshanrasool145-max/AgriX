import { GoogleGenAI, Chat, Modality } from "@google/genai";

const apiKey = process.env.API_KEY || ''; 

// We create a new instance when needed to ensure fresh config, 
// but can keep a base instance for simple calls.
const ai = new GoogleGenAI({ apiKey });

// --- 1. Chat (Gemini 3 Pro) ---
export const createAdvancedChat = (): Chat => {
  return ai.chats.create({
    model: 'gemini-3-pro-preview', // User requested AI powered chatbot using 3-pro
    config: {
      systemInstruction: `You are AgriX Pro, an expert agricultural consultant. 
      Analyze user queries deeply. If they ask about crop diseases, provide scientific diagnosis.
      If they ask about market trends, give detailed economic analysis.
      Support Urdu and English.`
    }
  });
};

// --- 2. Image Generation (Nano Banana Pro / Gemini 3 Pro Image) ---
export const generateCropImage = async (prompt: string, size: '1K'|'2K'|'4K', aspectRatio: string = '4:3'): Promise<string> => {
  try {
     // User MUST add image generation using gemini-3-pro-image-preview
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          imageSize: size,
          aspectRatio: aspectRatio as any
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated");
  } catch (error) {
    console.error("Image Gen Error:", error);
    throw error;
  }
};

// --- 3. Image Editing (Nano Banana / Gemini 2.5 Flash Image) ---
export const editCropImage = async (base64Image: string, prompt: string): Promise<string> => {
   // User MUST add text prompts to edit images using Gemini 2.5 Flash Image
   const response = await ai.models.generateContent({
     model: 'gemini-2.5-flash-image',
     contents: {
       parts: [
         { inlineData: { mimeType: 'image/jpeg', data: base64Image.split(',')[1] } },
         { text: prompt }
       ]
     }
   });

   for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No edited image returned");
};

// --- 4. Search Grounding (Gemini 2.5 Flash) ---
export const getGroundedMarketInfo = async (query: string): Promise<{text: string, sources: any[]}> => {
  // User MUST add Search Grounding using gemini-2.5-flash
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: query,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  return {
    text: response.text || "No information found.",
    sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
};

// --- 5. Maps Grounding (Gemini 2.5 Flash) ---
export const findNearbyMandis = async (location: string): Promise<{text: string, maps: any[]}> => {
  // User MUST add Maps Grounding using gemini-2.5-flash
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Find grain markets (mandis) near ${location}`,
    config: {
      tools: [{ googleMaps: {} }]
    }
  });
  
  return {
    text: response.text || "No markets found.",
    maps: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
};

// --- 6. Veo Video Generation ---
// User MUST add Veo 3 video generation using veo-3.1-fast-generate-preview
// User MUST use window.aistudio.hasSelectedApiKey() flow (handled in UI component usually, but we check key here)
export const generateVideoAd = async (prompt: string, imageBase64?: string): Promise<string> => {
  // We assume the caller has ensured a valid paid key is set in process.env.API_KEY via the UI flow
  const client = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  let operation;
  if (imageBase64) {
    operation = await client.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      image: {
        imageBytes: imageBase64.split(',')[1],
        mimeType: 'image/jpeg'
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });
  } else {
    operation = await client.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });
  }

  // Poll for completion
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await client.operations.getVideosOperation({ operation });
  }

  const uri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!uri) throw new Error("Video generation failed");
  
  // Fetch the actual video bytes
  const vidResponse = await fetch(`${uri}&key=${process.env.API_KEY}`);
  const blob = await vidResponse.blob();
  return URL.createObjectURL(blob);
};

// --- 7. Transcription (Gemini 2.5 Flash) ---
export const transcribeAudio = async (audioBase64: string): Promise<string> => {
  // User MUST add audio transcription using gemini-2.5-flash
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        { inlineData: { mimeType: 'audio/wav', data: audioBase64 } },
        { text: "Transcribe this audio exactly as spoken." }
      ]
    }
  });
  return response.text || "";
};

// --- 8. Analyze Image (Gemini 3 Pro Preview) ---
export const analyzeCropImage = async (base64Image: string): Promise<any> => {
  // User MUST add image understanding using gemini-3-pro-preview
  const prompt = `
    Analyze this crop image. 
    1. Identify the crop type.
    2. Estimate quality grade (A, B, or C).
    3. Estimate quantity if possible (bag count/heap size).
    Return JSON: { "cropType": string, "quality": "A"|"B"|"C", "description": string }
  `;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: base64Image.split(',')[1] } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json"
    }
  });
  
  return JSON.parse(response.text || "{}");
};

// --- 9. Thinking Mode (Gemini 3 Pro Preview) ---
export const generateDeepAnalysis = async (topic: string): Promise<string> => {
  // User MUST add thinking mode using gemini-3-pro-preview with thinkingBudget 32768
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: topic,
    config: {
      thinkingConfig: {
        thinkingBudget: 32768
      }
      // Note: Do not set maxOutputTokens
    }
  });
  return response.text || "Analysis failed.";
};

// --- 10. TTS (Gemini 2.5 Flash TTS) ---
export const speakText = async (text: string): Promise<void> => {
  // User MUST add TTS using gemini-2.5-flash-preview-tts
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-preview-tts',
    contents: { parts: [{ text }] },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Puck' } // Selecting a voice
        }
      }
    }
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (base64Audio) {
    const audio = new Audio(`data:audio/mp3;base64,${base64Audio}`);
    audio.play();
  }
};

// --- Legacy Function (Updated to use Search if needed or kept simple) ---
export const generateCropAnalysis = async (cropType: string, quality: string, location: string): Promise<{description: string, estimatedPrice: string}> => {
  // Using Flash-Lite for Fast Responses as requested in one feature
  const prompt = `
      Act as an agricultural expert.
      Selling ${cropType}, Quality ${quality}, in ${location}.
      Return JSON: { "description": "short sales pitch", "estimatedPrice": "price range" }
  `;

  try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-lite', // User MUST add low-latency responses
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });
      return JSON.parse(response.text || "{}");
  } catch (e) {
      return { description: "Error generating", estimatedPrice: "N/A" };
  }
};

export const createSupportChat = (): Chat => {
  // Kept for backward compatibility, but internally users should move to advanced chat
  return createAdvancedChat();
};