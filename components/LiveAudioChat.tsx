import React, { useState, useEffect, useRef } from 'react';
import { LiveService } from '../services/liveService';
import { Mic, MicOff, Volume2, X } from 'lucide-react';

export const LiveAudioChat: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [history, setHistory] = useState<{user: string, model: string}[]>([]);
  const liveServiceRef = useRef<LiveService | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);

  useEffect(() => {
    liveServiceRef.current = new LiveService(process.env.API_KEY || '');
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

    const handleAudio = async (base64: string) => {
      if (!audioContextRef.current) return;
      
      const ctx = audioContextRef.current;
      const binaryString = atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Decode raw PCM
      const dataInt16 = new Int16Array(bytes.buffer);
      const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
      const channelData = buffer.getChannelData(0);
      for (let i = 0; i < dataInt16.length; i++) {
        channelData[i] = dataInt16[i] / 32768.0;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);

      const now = ctx.currentTime;
      const startTime = Math.max(nextStartTimeRef.current, now);
      source.start(startTime);
      nextStartTimeRef.current = startTime + buffer.duration;
    };

    const handleTranscription = (user: string, model: string) => {
      setHistory(prev => [...prev, { user, model }]);
    };

    liveServiceRef.current.connect(handleAudio, handleTranscription, (err) => console.error(err))
      .then(() => setIsConnected(true));

    return () => {
      liveServiceRef.current?.disconnect();
      audioContextRef.current?.close();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-agri-800 to-agri-900 text-white">
      <div className="p-4 flex justify-between items-center">
        <h2 className="font-bold flex items-center gap-2">
          <Volume2 className="animate-pulse text-green-400" />
          Live Voice Assistant
        </h2>
        <button onClick={onClose} className="p-2 bg-white/10 rounded-full">
          <X />
        </button>
      </div>

      <div className="flex-grow p-6 flex flex-col items-center justify-center space-y-8">
        <div className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 ${isConnected ? 'bg-green-500 shadow-[0_0_50px_rgba(16,185,129,0.5)] scale-110' : 'bg-gray-600'}`}>
          <Mic className="w-16 h-16 text-white" />
        </div>
        <p className="text-agri-200 animate-pulse">
          {isConnected ? "Listening..." : "Connecting..."}
        </p>
      </div>

      <div className="h-1/3 bg-black/20 backdrop-blur-sm p-4 overflow-y-auto space-y-4">
        {history.map((turn, i) => (
          <div key={i} className="space-y-1 text-sm">
            <p className="text-gray-300">You: {turn.user}</p>
            <p className="text-green-300">AgriX: {turn.model}</p>
          </div>
        ))}
        {history.length === 0 && <p className="text-center text-gray-400 text-sm mt-4">Speak now to start conversation...</p>}
      </div>
    </div>
  );
};