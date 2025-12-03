import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";

export class LiveService {
  private ai: GoogleGenAI;
  private session: any; // Session type isn't fully exported yet, using any for now
  private active: boolean = false;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async connect(
    onAudioData: (base64: string) => void,
    onTranscription: (user: string, model: string) => void,
    onError: (err: any) => void
  ) {
    const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    let currentInputTranscription = '';
    let currentOutputTranscription = '';

    this.session = await this.ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks: {
        onopen: () => {
          console.log("Live Session Connected");
          this.active = true;

          // Stream mic data
          const source = inputAudioContext.createMediaStreamSource(stream);
          const processor = inputAudioContext.createScriptProcessor(4096, 1, 1);
          
          processor.onaudioprocess = (e) => {
            if (!this.active) return;
            const inputData = e.inputBuffer.getChannelData(0);
            const pcmBlob = this.createPcmBlob(inputData);
            this.session.sendRealtimeInput({ media: pcmBlob });
          };

          source.connect(processor);
          processor.connect(inputAudioContext.destination);
        },
        onmessage: (msg: LiveServerMessage) => {
          // Handle Audio Output
          const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audioData) {
            onAudioData(audioData);
          }

          // Handle Transcription
          if (msg.serverContent?.outputTranscription) {
            currentOutputTranscription += msg.serverContent.outputTranscription.text;
          }
          if (msg.serverContent?.inputTranscription) {
            currentInputTranscription += msg.serverContent.inputTranscription.text;
          }
          
          if (msg.serverContent?.turnComplete) {
            onTranscription(currentInputTranscription, currentOutputTranscription);
            currentInputTranscription = '';
            currentOutputTranscription = '';
          }
        },
        onclose: () => {
          console.log("Live Session Closed");
          this.active = false;
        },
        onerror: (err) => {
          console.error("Live Session Error", err);
          onError(err);
        }
      },
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: "You are a helpful AgriX voice assistant. Keep answers brief and helpful for farmers."
      }
    });
  }

  disconnect() {
    if (this.session) {
      // this.session.close(); // Method might differ based on exact SDK version, relying on flag
      this.active = false;
    }
  }

  private createPcmBlob(data: Float32Array): { data: string, mimeType: string } {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768;
    }
    
    // Manual Base64 Encode
    let binary = '';
    const bytes = new Uint8Array(int16.buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    
    return {
      data: btoa(binary),
      mimeType: 'audio/pcm;rate=16000'
    };
  }
}