import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { TrendingUp, ArrowUpRight, Search, Map, BrainCircuit, Volume2, Loader2 } from 'lucide-react';
import { getGroundedMarketInfo, findNearbyMandis, generateDeepAnalysis, speakText } from '../services/geminiService';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export const Home: React.FC = () => {
  const { user } = useAppContext();
  const [insight, setInsight] = useState<{text: string, sources?: any[]} | null>(null);
  const [loading, setLoading] = useState(false);

  // --- Features ---
  const handleMarketSearch = async () => {
    setLoading(true);
    const result = await getGroundedMarketInfo("Latest wheat and cotton prices in Punjab Pakistan today");
    setInsight(result);
    setLoading(false);
  };

  const handleFindMandis = async () => {
    setLoading(true);
    const result = await findNearbyMandis(user?.location || "Okara");
    setInsight({ text: result.text, sources: result.maps });
    setLoading(false);
  };

  const handleDeepAnalysis = async () => {
    setLoading(true);
    const text = await generateDeepAnalysis("Analyze the impact of recent fuel price hikes on crop transportation costs in Pakistan for small farmers.");
    setInsight({ text: text });
    setLoading(false);
  };

  const handleSpeak = () => {
    if (insight?.text) speakText(insight.text);
  };

  // Mock Chart Data
  const priceHistory = [
    { day: 'Mon', price: 4200 }, { day: 'Tue', price: 4250 }, { day: 'Wed', price: 4300 },
    { day: 'Thu', price: 4280 }, { day: 'Fri', price: 4400 }, { day: 'Sat', price: 4450 }, { day: 'Sun', price: 4500 },
  ];

  return (
    <div className="p-4 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Hello, {user?.name.split(' ')[0]} 👋</h1>
          <p className="text-sm text-gray-500">Here is today's market update.</p>
        </div>
      </div>

      {/* AI Smart Action Bar */}
      <div className="grid grid-cols-3 gap-2">
        <button onClick={handleMarketSearch} className="flex flex-col items-center justify-center p-3 bg-blue-50 text-blue-700 rounded-xl border border-blue-100 hover:bg-blue-100 transition">
          <Search className="w-5 h-5 mb-1" />
          <span className="text-[10px] font-bold">Search Rates</span>
        </button>
        <button onClick={handleFindMandis} className="flex flex-col items-center justify-center p-3 bg-green-50 text-green-700 rounded-xl border border-green-100 hover:bg-green-100 transition">
          <Map className="w-5 h-5 mb-1" />
          <span className="text-[10px] font-bold">Find Mandis</span>
        </button>
        <button onClick={handleDeepAnalysis} className="flex flex-col items-center justify-center p-3 bg-purple-50 text-purple-700 rounded-xl border border-purple-100 hover:bg-purple-100 transition">
          <BrainCircuit className="w-5 h-5 mb-1" />
          <span className="text-[10px] font-bold">Deep Trends</span>
        </button>
      </div>

      {/* AI Insight Result Card */}
      {(loading || insight) && (
        <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-200 animate-in fade-in slide-in-from-top-4">
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-agri-600" /> AI Market Insight
            </h3>
            {insight && (
              <button onClick={handleSpeak} className="p-1 hover:bg-gray-100 rounded-full">
                <Volume2 className="w-4 h-4 text-gray-500" />
              </button>
            )}
          </div>
          
          {loading ? (
             <div className="py-4 flex justify-center"><Loader2 className="animate-spin text-agri-600" /></div>
          ) : (
             <div className="text-sm text-gray-700 space-y-2">
               <p>{insight?.text}</p>
               {insight?.sources && insight.sources.length > 0 && (
                 <div className="text-xs bg-gray-50 p-2 rounded">
                   <strong>Sources:</strong> {insight.sources.length} citations found.
                 </div>
               )}
             </div>
          )}
        </div>
      )}

      {/* Market Chart */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
        <h2 className="font-bold text-gray-900 mb-4">Wheat Price Trend</h2>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={priceHistory}>
              <defs>
                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 10}} dy={10} />
              <YAxis hide domain={['dataMin - 100', 'dataMax + 100']} />
              <Tooltip />
              <Area type="monotone" dataKey="price" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorPrice)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};