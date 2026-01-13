import React from 'react';
import { Layers, Aperture, Video } from 'lucide-react';
import { RenderSettings } from '../types';

interface EffectControlsProps {
  settings: RenderSettings;
  onChange: (s: RenderSettings) => void;
  onExport: () => void;
  isExporting: boolean;
}

const EffectControls: React.FC<EffectControlsProps> = ({ settings, onChange, onExport, isExporting }) => {
  return (
    <div className="p-4 border-t border-zinc-800 bg-zinc-900/50">
      <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-3 flex items-center gap-2">
        <Layers size={12} /> Viewport Effects
      </h3>

      {/* Parallax */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-1">
          <label className="text-xs text-zinc-400 flex items-center gap-1">
            <input 
                type="checkbox" 
                checked={settings.parallaxEnabled}
                onChange={(e) => onChange({...settings, parallaxEnabled: e.target.checked})}
                className="rounded border-zinc-700 bg-zinc-800 accent-blue-500"
            />
            Parallax Force
          </label>
        </div>
        <input
          type="range"
          min="0"
          max="50"
          value={settings.parallaxStrength}
          onChange={(e) => onChange({ ...settings, parallaxStrength: parseInt(e.target.value) })}
          disabled={!settings.parallaxEnabled}
          className={`w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500 ${!settings.parallaxEnabled && 'opacity-50'}`}
        />
      </div>

      {/* Depth of Field */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-1">
          <label className="text-xs text-zinc-400 flex items-center gap-1">
            <input 
                type="checkbox" 
                checked={settings.dofEnabled}
                onChange={(e) => onChange({...settings, dofEnabled: e.target.checked})}
                className="rounded border-zinc-700 bg-zinc-800 accent-blue-500"
            />
            <Aperture size={10} /> Focus Depth
          </label>
          <span className="text-[10px] text-zinc-500">{settings.focusDepth}</span>
        </div>
        <input
          type="range"
          min="0"
          max="10"
          step="0.1"
          value={settings.focusDepth}
          onChange={(e) => onChange({ ...settings, focusDepth: parseFloat(e.target.value) })}
          disabled={!settings.dofEnabled}
          className={`w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500 ${!settings.dofEnabled && 'opacity-50'}`}
        />
        
        <div className="flex justify-between items-center mt-2 mb-1">
             <label className="text-[10px] text-zinc-500">Blur Strength</label>
        </div>
        <input
          type="range"
          min="0"
          max="5"
          step="0.1"
          value={settings.blurStrength}
          onChange={(e) => onChange({ ...settings, blurStrength: parseFloat(e.target.value) })}
          disabled={!settings.dofEnabled}
          className={`w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-purple-500 ${!settings.dofEnabled && 'opacity-50'}`}
        />
      </div>

      <button
        onClick={onExport}
        disabled={isExporting}
        className={`
            w-full py-2 px-3 rounded text-xs font-semibold uppercase tracking-wider
            flex items-center justify-center gap-2 transition-all
            ${isExporting 
                ? 'bg-zinc-800 text-zinc-500 cursor-wait' 
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20'}
        `}
      >
        {isExporting ? 'Rendering GIF...' : <><Video size={14} /> Export 3D GIF</>}
      </button>
    </div>
  );
};

export default EffectControls;
