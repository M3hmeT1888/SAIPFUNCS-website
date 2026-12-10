import { useNavigate } from 'react-router-dom';

export default function Home() {
  const navigate = useNavigate();
  return (
    <div className="min-h-[100dvh] bg-[#020617] flex flex-col items-center justify-center p-4 text-center overflow-hidden relative font-mono">
      
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-[#020617] to-[#020617]"></div>
      
      <div className="relative z-10 space-y-10 md:space-y-12 w-full max-w-5xl">
        <h1 className="text-5xl sm:text-7xl md:text-8xl font-black text-white tracking-tighter italic uppercase drop-shadow-2xl break-words">
          SAİP<span className="text-blue-500">FUNCS.CO</span>
        </h1>
        
        <div className="flex flex-col md:flex-row gap-4 md:gap-6 justify-center px-4 md:px-0">
          <button 
            onClick={() => navigate('/sandbox')}
            className="px-8 py-5 md:px-12 md:py-6 bg-[#020617] border-2 border-blue-600 text-blue-400 font-bold rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-[0_0_20px_rgba(37,99,235,0.2)] uppercase tracking-widest hover:scale-105"
          >
            Sandbox Modu
          </button>

          <button 
            onClick={() => navigate('/infinitemode')}
            className="px-8 py-5 md:px-12 md:py-6 bg-[#020617] border-2 border-purple-600 text-purple-400 font-bold rounded-xl hover:bg-purple-600 hover:text-white transition-all shadow-[0_0_20px_rgba(147,51,234,0.2)] uppercase tracking-widest hover:scale-105"
          >
            Sonsuz Mod
          </button>
          
          <button 
            onClick={() => navigate('/levels')}
            className="px-8 py-5 md:px-12 md:py-6 bg-[#020617] border-2 border-emerald-600 text-emerald-400 font-bold rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] uppercase tracking-widest hover:scale-105"
          >
            Bölümler
          </button>
        </div>
      </div>
    </div>
  );
}