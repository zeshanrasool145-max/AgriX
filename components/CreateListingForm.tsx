import React, { useState, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { 
  generateCropImage, 
  editCropImage, 
  analyzeCropImage, 
  transcribeAudio, 
  generateCropAnalysis 
} from '../services/geminiService';
import { CROP_TYPES, MOCK_LOCATIONS } from '../constants';
import { DealStatus } from '../types';
import { Loader2, Sparkles, Image as ImageIcon, Mic, Camera, Wand2 } from 'lucide-react';

export const CreateListingForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { addListing, user } = useAppContext();
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  
  // Image Feature States
  const [activeTab, setActiveTab] = useState<'UPLOAD' | 'GENERATE'>('UPLOAD');
  const [imagePrompt, setImagePrompt] = useState('');
  const [editPrompt, setEditPrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const [formData, setFormData] = useState({
    cropType: CROP_TYPES[0],
    quantity: '',
    quality: 'A',
    location: MOCK_LOCATIONS[0],
    basePrice: '',
    description: '',
    estimatedPrice: '',
    imageUrl: ''
  });

  // --- 1. Image Generation (Nano Banana Pro) ---
  const handleGenerateImage = async () => {
    if(!imagePrompt) return;
    setAnalyzing(true);
    try {
      const img = await generateCropImage(imagePrompt, '1K', '4:3');
      setGeneratedImage(img);
      setFormData(prev => ({ ...prev, imageUrl: img }));
    } catch (e) {
      alert("Image generation failed");
    } finally {
      setAnalyzing(false);
    }
  };

  // --- 2. Image Editing (Nano Banana Flash) ---
  const handleEditImage = async () => {
    if(!generatedImage || !editPrompt) return;
    setAnalyzing(true);
    try {
      const img = await editCropImage(generatedImage, editPrompt);
      setGeneratedImage(img);
      setFormData(prev => ({ ...prev, imageUrl: img }));
      setEditPrompt('');
    } catch (e) {
      alert("Edit failed");
    } finally {
      setAnalyzing(false);
    }
  };

  // --- 3. Image Analysis (Gemini 3 Pro) ---
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        setGeneratedImage(base64);
        setFormData(prev => ({ ...prev, imageUrl: base64 }));
        
        // Auto Analyze
        setAnalyzing(true);
        try {
          const analysis = await analyzeCropImage(base64);
          if (analysis.cropType) setFormData(prev => ({ ...prev, cropType: analysis.cropType }));
          if (analysis.quality) setFormData(prev => ({ ...prev, quality: analysis.quality }));
          if (analysis.description) setFormData(prev => ({ ...prev, description: analysis.description }));
        } catch(e) { console.error(e); }
        setAnalyzing(false);
      };
      reader.readAsDataURL(file);
    }
  };

  // --- 4. Transcription (Gemini 2.5 Flash) ---
  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        const chunks: BlobPart[] = [];
        
        mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorder.onstop = async () => {
          const blob = new Blob(chunks, { type: 'audio/wav' }); // simplistic container
          const reader = new FileReader();
          reader.onloadend = async () => {
            const base64 = (reader.result as string).split(',')[1];
            setAnalyzing(true);
            const text = await transcribeAudio(base64);
            setFormData(prev => ({ ...prev, description: prev.description + " " + text }));
            setAnalyzing(false);
          };
          reader.readAsDataURL(blob);
        };
        mediaRecorder.start();
        setIsRecording(true);
      } catch (e) {
        alert("Microphone access denied");
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      addListing({
        id: Math.random().toString(36).substr(2, 9),
        farmerName: user?.name || 'Farmer',
        cropType: formData.cropType,
        quantity: Number(formData.quantity),
        quality: formData.quality as 'A'|'B'|'C',
        location: formData.location,
        basePrice: Number(formData.basePrice),
        description: formData.description,
        imageUrl: formData.imageUrl || `https://picsum.photos/seed/${formData.cropType}/400/300`,
        status: DealStatus.OPEN,
        offers: [],
        createdAt: Date.now()
      });
      setLoading(false);
      onClose();
    }, 1000);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-lg border border-gray-100 mb-8">
      <h2 className="text-2xl font-bold text-agri-800 mb-6">Post New Crop</h2>
      
      {/* Image Section */}
      <div className="mb-6 p-4 bg-gray-50 rounded-xl border border-gray-200">
         <div className="flex gap-4 mb-4 text-sm">
           <button 
             onClick={() => setActiveTab('UPLOAD')}
             className={`pb-1 ${activeTab === 'UPLOAD' ? 'text-agri-600 border-b-2 border-agri-600 font-bold' : 'text-gray-500'}`}
           >
             Upload & Analyze
           </button>
           <button 
             onClick={() => setActiveTab('GENERATE')}
             className={`pb-1 ${activeTab === 'GENERATE' ? 'text-agri-600 border-b-2 border-agri-600 font-bold' : 'text-gray-500'}`}
           >
             AI Generate (No Photo)
           </button>
         </div>

         <div className="min-h-[200px] flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg bg-white relative overflow-hidden">
            {generatedImage ? (
              <>
                 <img src={generatedImage} alt="Crop" className="h-48 object-cover" />
                 {/* Image Editing Overlay */}
                 <div className="absolute bottom-0 w-full bg-black/50 p-2 flex gap-2">
                    <input 
                      type="text" 
                      placeholder="AI Edit: e.g. 'Add a retro filter'" 
                      className="flex-grow text-xs rounded px-2 py-1 text-black"
                      value={editPrompt}
                      onChange={e => setEditPrompt(e.target.value)}
                    />
                    <button onClick={handleEditImage} disabled={analyzing} className="bg-white rounded px-2 text-xs">
                      <Wand2 className="w-3 h-3 text-purple-600" />
                    </button>
                 </div>
              </>
            ) : (
              activeTab === 'UPLOAD' ? (
                <label className="cursor-pointer text-center p-4">
                  <Camera className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                  <span className="text-sm text-gray-500">Click to Upload</span>
                  <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                </label>
              ) : (
                <div className="p-4 w-full">
                   <textarea 
                     className="w-full text-xs border rounded p-2 mb-2" 
                     placeholder="Describe image to generate..."
                     value={imagePrompt}
                     onChange={e => setImagePrompt(e.target.value)}
                   />
                   <button 
                     onClick={handleGenerateImage} 
                     disabled={analyzing}
                     className="w-full bg-agri-600 text-white text-xs py-2 rounded"
                   >
                     {analyzing ? <Loader2 className="w-3 h-3 animate-spin mx-auto"/> : 'Generate Image'}
                   </button>
                </div>
              )
            )}
         </div>
         {analyzing && <p className="text-xs text-agri-600 mt-2 flex items-center"><Loader2 className="w-3 h-3 mr-1 animate-spin"/> Processing...</p>}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Basic Fields */}
        <div className="grid grid-cols-2 gap-4">
          <select 
            className="p-2 border rounded"
            value={formData.cropType}
            onChange={e => setFormData({...formData, cropType: e.target.value})}
          >
            {CROP_TYPES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input 
            type="number" 
            placeholder="Qty (kg)"
            className="p-2 border rounded"
            required
            value={formData.quantity}
            onChange={e => setFormData({...formData, quantity: e.target.value})}
          />
        </div>

        {/* Voice Description */}
        <div className="relative">
          <textarea 
             placeholder="Description"
             className="w-full rounded-md border-gray-300 p-2 text-sm border pr-10"
             rows={3}
             value={formData.description}
             onChange={e => setFormData({...formData, description: e.target.value})}
           />
           <button 
             type="button"
             onClick={toggleRecording}
             className={`absolute right-2 bottom-2 p-1.5 rounded-full ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-100 text-gray-600'}`}
           >
             <Mic className="w-4 h-4" />
           </button>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded text-sm">Cancel</button>
          <button type="submit" disabled={loading} className="px-4 py-2 bg-agri-600 text-white rounded text-sm font-medium">Post</button>
        </div>
      </form>
    </div>
  );
};