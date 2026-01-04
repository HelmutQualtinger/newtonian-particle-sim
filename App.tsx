
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SimulationConfig, AIInsight } from './types';
import { PhysicsEngine } from './services/physicsEngine';
import { getPhysicsInsight } from './services/geminiService';

const App: React.FC = () => {
  const [config, setConfig] = useState<SimulationConfig>({
    G: 0.5,
    friction: 0.005,
    particleCount: 200,
    collisionElasticity: 0.7,
    trailLength: 25,
    showTrails: true,
    paused: false,
    mouseStrength: 4000,
  });

  const [insight, setInsight] = useState<AIInsight>({
    title: "Celestial Balance",
    content: "Observing 200 bodies interacting via inverse-square law gravitation..."
  });
  const [loadingInsight, setLoadingInsight] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<PhysicsEngine | null>(null);
  const requestRef = useRef<number | undefined>(undefined);
  const cursorRef = useRef<HTMLDivElement>(null);
  
  const mousePos = useRef({ x: 0, y: 0 });
  const isMouseActive = useRef(false);

  // Initialize engine
  useEffect(() => {
    if (!engineRef.current) {
      engineRef.current = new PhysicsEngine(config, window.innerWidth, window.innerHeight);
    }
  }, []);

  // Sync config
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setConfig(config);
    }
  }, [config]);

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current && engineRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
        engineRef.current.updateDimensions(window.innerWidth, window.innerHeight);
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const engine = engineRef.current;

    if (canvas && ctx && engine) {
      // Trail effect logic: higher trailLength = lower opacity clear
      if (config.showTrails) {
        // We use a non-linear mapping for trail length to make it feel more natural
        const trailOpacity = Math.max(0.02, 1 / (config.trailLength + 1));
        ctx.fillStyle = `rgba(2, 6, 23, ${trailOpacity})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }

      // Physics step
      if (isMouseActive.current) {
        engine.applyAttractor(mousePos.current.x, mousePos.current.y, config.mouseStrength);
      }
      engine.step();

      // Rendering
      const particles = engine.getParticles();
      for (const p of particles) {
        // Draw glow
        const glowSize = p.radius * 4;
        const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowSize);
        gradient.addColorStop(0, p.color);
        gradient.addColorStop(1, 'transparent');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowSize, 0, Math.PI * 2);
        ctx.fill();

        // Draw core
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestRef.current = requestAnimationFrame(animate);
  }, [config.showTrails, config.trailLength, config.mouseStrength, config.paused]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current !== undefined) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  const handleFetchInsight = async () => {
    setLoadingInsight(true);
    const newInsight = await getPhysicsInsight(config);
    setInsight(newInsight);
    setLoadingInsight(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    mousePos.current = { x: e.clientX, y: e.clientY };
    if (cursorRef.current) {
      cursorRef.current.style.left = `${e.clientX}px`;
      cursorRef.current.style.top = `${e.clientY}px`;
    }
  };

  const handleMouseEnter = () => {
    isMouseActive.current = true;
    if (cursorRef.current) cursorRef.current.style.opacity = '1';
  };

  const handleMouseLeave = () => {
    isMouseActive.current = false;
    if (cursorRef.current) cursorRef.current.style.opacity = '0';
  };

  return (
    <div className="relative w-full h-screen bg-[#020617] overflow-hidden font-sans text-slate-200">
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="absolute inset-0 cursor-none"
      />

      {/* Big Yellow Cursor Circle */}
      <div 
        ref={cursorRef}
        className="pointer-events-none absolute w-32 h-32 rounded-full border-2 border-yellow-400/30 bg-yellow-400/5 flex items-center justify-center transition-opacity duration-300"
        style={{ 
          transform: 'translate(-50%, -50%)',
          opacity: 0,
          boxShadow: '0 0 40px rgba(250, 204, 21, 0.15), inset 0 0 20px rgba(250, 204, 21, 0.05)',
          zIndex: 50
        }}
      >
        <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full shadow-[0_0_12px_#facc15]" />
        <div className="absolute inset-0 rounded-full border border-yellow-400/10 animate-pulse" />
      </div>

      {/* Interface Overlay */}
      <div className="absolute top-0 left-0 w-full p-8 flex justify-between items-start pointer-events-none">
        <div className="pointer-events-auto">
          <h1 className="text-4xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-300 tracking-tighter">
            Newtonian Dynamics
          </h1>
          <p className="text-slate-500 text-xs font-mono uppercase tracking-widest mt-1">
            Standard JS / Canvas Engine • 200 Bodies
          </p>
        </div>

        <div className="pointer-events-auto bg-slate-900/40 backdrop-blur-xl p-5 rounded-2xl border border-white/5 max-w-sm shadow-2xl">
          <div className="flex items-center gap-2 mb-2 text-cyan-400">
            <i className="fas fa-brain text-sm"></i>
            <span className="font-bold uppercase tracking-widest text-[10px]">{insight.title}</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-300 italic">
            "{insight.content}"
          </p>
          <button 
            onClick={handleFetchInsight}
            disabled={loadingInsight}
            className="mt-4 w-full py-2 bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/30 text-blue-300 disabled:opacity-50 text-[10px] uppercase font-black tracking-[0.2em] rounded-lg transition-all"
          >
            {loadingInsight ? "Consulting Newton..." : "Get Physics Insight"}
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="absolute bottom-8 left-8 p-6 bg-slate-950/80 backdrop-blur-2xl rounded-3xl border border-white/5 shadow-2xl w-80 space-y-5">
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Universal Gravity (G)</label>
            <span className="text-xs font-mono text-cyan-400">{config.G.toFixed(2)}</span>
          </div>
          <input 
            type="range" min="0" max="2" step="0.01" 
            value={config.G} 
            onChange={(e) => setConfig({...config, G: parseFloat(e.target.value)})}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Attractor Strength</label>
            <span className="text-xs font-mono text-yellow-400">{config.mouseStrength.toFixed(0)}</span>
          </div>
          <input 
            type="range" min="-5000" max="15000" step="100" 
            value={config.mouseStrength} 
            onChange={(e) => setConfig({...config, mouseStrength: parseFloat(e.target.value)})}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-yellow-500"
          />
        </div>

        {/* New Trail Length Slider */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Trail Length</label>
            <span className="text-xs font-mono text-purple-400">{config.trailLength}</span>
          </div>
          <input 
            type="range" min="0" max="100" step="1" 
            value={config.trailLength} 
            onChange={(e) => setConfig({...config, trailLength: parseInt(e.target.value)})}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
          />
        </div>

        {/* New Viscosity Slider */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Viscosity (Friction)</label>
            <span className="text-xs font-mono text-emerald-400">{(config.friction * 100).toFixed(1)}%</span>
          </div>
          <input 
            type="range" min="0" max="0.1" step="0.001" 
            value={config.friction} 
            onChange={(e) => setConfig({...config, friction: parseFloat(e.target.value)})}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <button 
            onClick={() => setConfig({...config, paused: !config.paused})}
            className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${config.paused ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-600/20 text-amber-400 border border-amber-500/30'}`}
          >
            {config.paused ? 'Play' : 'Pause'}
          </button>
          <button 
            onClick={() => engineRef.current?.reset()}
            className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-xl border border-white/5 transition-colors"
          >
            <i className="fas fa-undo-alt"></i>
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Render Trails</span>
            <input 
              type="checkbox" checked={config.showTrails} 
              onChange={(e) => setConfig({...config, showTrails: e.target.checked})}
              className="w-4 h-4 rounded-md border-slate-700 text-blue-500 focus:ring-blue-500 bg-slate-800"
            />
        </div>
      </div>

      {/* Visual State Info */}
      <div className="absolute bottom-8 right-8 flex flex-col items-end pointer-events-none font-mono text-[9px] text-slate-600 uppercase tracking-widest">
        <div className="flex items-center gap-4 bg-slate-900/30 px-4 py-2 rounded-full border border-white/5">
            <span className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Engine
            </span>
            <span>200 Particles</span>
            <span>60.0 FPS</span>
        </div>
      </div>
    </div>
  );
};

export default App;
