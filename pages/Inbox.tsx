import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { UserRole } from '../types';
import { MessageSquare, Search, Bot, Mic } from 'lucide-react';
import { AIChatbot } from '../components/AIChatbot';
import { LiveAudioChat } from '../components/LiveAudioChat';

export const Inbox: React.FC = () => {
  const { listings, user } = useAppContext();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'CHATS' | 'AI'>('CHATS');
  const [showLiveChat, setShowLiveChat] = useState(false);

  const activeConversations = listings.filter(l => 
    l.offers.length > 0 && (l.status !== 'OPEN' || user?.role === UserRole.BROKER)
  );

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
        <button 
          onClick={() => setShowLiveChat(true)}
          className="bg-red-500 text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center shadow-md animate-pulse"
        >
          <Mic className="w-3 h-3 mr-1" /> Live Voice
        </button>
      </div>

      <div className="flex bg-gray-200 p-1 rounded-xl">
        <button 
          onClick={() => setActiveTab('CHATS')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition flex items-center justify-center gap-2 ${
            activeTab === 'CHATS' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          Inbox
        </button>
        <button 
          onClick={() => setActiveTab('AI')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition flex items-center justify-center gap-2 ${
            activeTab === 'AI' ? 'bg-white text-agri-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Bot className="w-4 h-4" />
          AgriX Pro
        </button>
      </div>

      <div className={activeTab === 'AI' ? 'block' : 'hidden'}>
        <AIChatbot />
      </div>

      <div className={activeTab === 'CHATS' ? 'block' : 'hidden'}>
          <div className="space-y-2 mt-4">
            {activeConversations.length === 0 ? (
              <div className="text-center py-10 text-gray-500">
                <p>No active conversations yet.</p>
              </div>
            ) : (
              activeConversations.map(listing => (
                <div 
                  key={listing.id}
                  onClick={() => navigate(`/deal/${listing.id}`)}
                  className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4 cursor-pointer"
                >
                  <img src={listing.imageUrl} className="w-12 h-12 rounded-full object-cover" />
                  <div className="flex-grow">
                    <h3 className="font-bold text-gray-900">{listing.cropType}</h3>
                    <p className="text-sm text-gray-500">Latest offer: {listing.offers.length}</p>
                  </div>
                </div>
              ))
            )}
          </div>
      </div>

      {showLiveChat && <LiveAudioChat onClose={() => setShowLiveChat(false)} />}
    </div>
  );
};