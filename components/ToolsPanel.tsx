import React from 'react';
import { Brush, Eraser, Minus, Plus, RotateCcw, Palette } from 'lucide-react';
import { ToolSettings } from '../types';

interface ToolsPanelProps {
  settings: ToolSettings;
  onChange: (settings: ToolSettings) => void;
  onUndo: () => void;
}

const COLORS = [
  '#ffffff', '#ef4444', '#f97316', '#eab308', '#22c55e', 
  '#3b82f6', '#a855f7', '#ec4899', '#71717a', '#000000'
];

const ToolsPanel: React.FC<ToolsPanelProps> = ({ settings, onChange, onUndo }) => {
  const isCustomColor = !COLORS.includes(settings.color);

  return (
    <div className="p-4 border-b border-zinc-800">
      <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-3">Tools</h3>
      
      {/* Tool Selection */}
      <div className="flex gap-2 mb-4">
        <div className="flex-1 flex gap-2 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            <button
            onClick={() => onChange({ ...settings, tool: 'brush' })}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${
                settings.tool === 'brush' 
                ? 'bg-zinc-800 text-white shadow-sm' 
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Brush Tool"
            >
            <Brush size={16} />
            </button>
            <button
            onClick={() => onChange({ ...settings, tool: 'eraser' })}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${
                settings.tool === 'eraser' 
                ? 'bg-zinc-800 text-white shadow-sm' 
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Eraser Tool"
            >
            <Eraser size={16} />
            </button>
        </div>
        
        <button
            onClick={onUndo}
            className="flex items-center justify-center px-3 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
            title="Undo Last Stroke (Active Layer)"
        >
            <RotateCcw size={16} />
        </button>
      </div>

      {/* Size Slider */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-1">
          <label className="text-xs text-zinc-400">Size</label>
          <span className="text-xs text-zinc-500">{settings.size}px</span>
        </div>
        <div className="flex items-center gap-2">
          <Minus size={12} className="text-zinc-600" />
          <input
            type="range"
            min="1"
            max="100"
            value={settings.size}
            onChange={(e) => onChange({ ...settings, size: parseInt(e.target.value) })}
            className="flex-1 h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
          <Plus size={12} className="text-zinc-600" />
        </div>
      </div>

      {/* Color Grid */}
      <div className="grid grid-cols-5 gap-2">
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => onChange({ ...settings, color: c })}
            className={`
              w-full aspect-square rounded-full border-2 transition-transform hover:scale-110
              ${settings.color === c ? 'border-blue-500 shadow-md shadow-blue-900/20' : 'border-transparent hover:border-zinc-600'}
            `}
            style={{ backgroundColor: c }}
          />
        ))}
        
        {/* Custom Color Picker Button */}
        <div 
            className={`
                relative w-full aspect-square rounded-full overflow-hidden border-2 transition-all group
                ${isCustomColor ? 'border-blue-500 scale-105 shadow-md shadow-blue-900/20' : 'border-zinc-700 hover:border-zinc-500 hover:scale-105'}
            `}
            title="Pick any color"
        >
            {/* Spectrum Background */}
            <div className="absolute inset-0 bg-[conic-gradient(from_90deg,#ef4444,#f97316,#eab308,#22c55e,#3b82f6,#a855f7,#ec4899,#ef4444)] opacity-80 group-hover:opacity-100 transition-opacity" />
            
            {/* Icon Overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/10 group-hover:bg-transparent transition-colors">
                <Palette size={18} className="text-white drop-shadow-md stroke-[2.5]" />
            </div>

            <input 
                type="color" 
                value={settings.color}
                onChange={(e) => onChange({...settings, color: e.target.value})}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
        </div>
      </div>
    </div>
  );
};

export default ToolsPanel;