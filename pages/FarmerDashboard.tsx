import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { CreateListingForm } from '../components/CreateListingForm';
import { Plus, MapPin, Package, DollarSign, Clock, PlayCircle, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { generateVideoAd } from '../services/geminiService';

export const FarmerDashboard: React.FC = () => {
  const { listings } = useAppContext();
  const [showForm, setShowForm] = useState(false);
  const [generatingVideoId, setGeneratingVideoId] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleGenerateVideo = async (e: React.MouseEvent, listing: any) => {
    e.stopPropagation();
    
    // Check for API Key selection for Veo (Simulated check)
    if (!(window as any).aistudio?.hasSelectedApiKey) {
       // In a real environment, this object is injected. We simulate success if not present in dev.
       console.warn("AI Studio object not found, assuming key exists in env");
    } else {
       if (!await (window as any).aistudio.hasSelectedApiKey()) {
         await (window as any).aistudio.openSelectKey();
         return; // Wait for user to select key and retry
       }
    }

    setGeneratingVideoId(listing.id);
    try {
      const videoUrl = await generateVideoAd(`Cinematic video of ${listing.cropType} farm in ${listing.location}`, listing.imageUrl);
      window.open(videoUrl, '_blank'); // Open video in new tab for now
    } catch (err) {
      alert("Video generation failed. Ensure you have a paid key.");
    } finally {
      setGeneratingVideoId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Farmer Dashboard</h1>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="bg-agri-600 hover:bg-agri-700 text-white px-4 py-2 rounded-lg flex items-center shadow transition"
        >
          {showForm ? 'Close' : <><Plus className="w-5 h-5 mr-2" /> Post Crop</>}
        </button>
      </div>

      {showForm && <CreateListingForm onClose={() => setShowForm(false)} />}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {listings.map(listing => (
          <div 
            key={listing.id} 
            onClick={() => navigate(`/deal/${listing.id}`)}
            className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition cursor-pointer group"
          >
            <div className="h-48 overflow-hidden relative">
               <img src={listing.imageUrl} alt={listing.cropType} className="w-full h-full object-cover" />
               <div className="absolute top-2 right-2">
                 <button 
                   onClick={(e) => handleGenerateVideo(e, listing)}
                   disabled={generatingVideoId === listing.id}
                   className="bg-black/50 hover:bg-black/70 text-white text-xs px-2 py-1 rounded flex items-center backdrop-blur-sm"
                 >
                   {generatingVideoId === listing.id ? <Loader2 className="w-3 h-3 animate-spin"/> : <PlayCircle className="w-3 h-3 mr-1" />}
                   Generate Ad
                 </button>
               </div>
            </div>
            
            <div className="p-5">
              <h3 className="text-xl font-bold text-gray-900">{listing.cropType}</h3>
              <p className="text-gray-500 text-sm flex items-center"><MapPin className="w-3 h-3 mr-1"/> {listing.location}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};