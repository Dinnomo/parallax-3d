import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Trash2, GripVertical } from 'lucide-react';
import { Layer } from '../types';

interface LayerItemProps {
  layer: Layer;
  isActive: boolean;
  onSelect: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onUpdateDepth: (id: string, depth: number) => void;
  onDelete: (id: string) => void;
  onReorder: (draggedId: string, targetId: string) => void;
  onRename: (id: string, newName: string) => void;
}

const LayerItem: React.FC<LayerItemProps> = ({
  layer,
  isActive,
  onSelect,
  onToggleVisible,
  onUpdateDepth,
  onDelete,
  onReorder,
  onRename,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  // Renaming state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(layer.name);

  // Interaction state to prevent drag conflicts with sliders
  const [isControlInteraction, setIsControlInteraction] = useState(false);

  // Sync internal name state if prop changes (e.g. undo/reset)
  useEffect(() => {
    setEditName(layer.name);
  }, [layer.name]);

  const handleDragStart = (e: React.DragEvent) => {
    if (isEditing || isControlInteraction) {
        e.preventDefault();
        return;
    }
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', layer.id);
    setIsDragging(true);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    setIsDragOver(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessary to allow dropping
    if (!isDragOver && !isDragging) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const draggedId = e.dataTransfer.getData('text/plain');
    if (draggedId && draggedId !== layer.id) {
        onReorder(draggedId, layer.id);
    }
  };
  
  // Rename Handlers
  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const saveName = () => {
    if (editName.trim()) {
      onRename(layer.id, editName.trim());
    } else {
      setEditName(layer.name); // Revert if empty
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveName();
    } else if (e.key === 'Escape') {
      setEditName(layer.name);
      setIsEditing(false);
    }
    e.stopPropagation(); // Prevent other app shortcuts
  };

  return (
    <div
      draggable={!isEditing && !isControlInteraction}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => onSelect(layer.id)}
      className={`
        flex flex-col gap-2 p-3 border-b border-zinc-800 transition-all cursor-pointer select-none
        ${isActive ? 'bg-zinc-800/80 border-l-2 border-l-blue-500' : 'bg-zinc-900 hover:bg-zinc-800/50 border-l-2 border-l-transparent'}
        ${isDragOver ? 'border-t-2 border-t-blue-500 bg-zinc-800' : ''}
        ${isDragging ? 'opacity-40' : 'opacity-100'}
      `}
    >
      <div className="flex items-center justify-between h-6">
        <div className="flex items-center gap-2 overflow-hidden flex-1 mr-2">
            {/* Grip Handle */}
            <div className="text-zinc-600 cursor-grab active:cursor-grabbing hover:text-zinc-400 shrink-0">
                <GripVertical size={16} />
            </div>
            
            {/* Layer Name / Edit Input */}
            {isEditing ? (
                <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={saveName}
                    onKeyDown={handleKeyDown}
                    autoFocus
                    // Stop propagation on click/down to prevent layer selection/drag interference while editing
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()} 
                    className="w-full text-sm font-medium bg-zinc-950 text-white border border-blue-500 rounded px-1.5 py-0.5 outline-none min-w-0"
                />
            ) : (
                <span 
                    onDoubleClick={handleDoubleClick}
                    title="Double-click to rename"
                    className={`text-sm font-medium truncate w-full ${isActive ? 'text-white' : 'text-zinc-400'}`}
                >
                    {layer.name}
                </span>
            )}
        </div>
        
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); onToggleVisible(layer.id); }}
            className="p-1 text-zinc-500 hover:text-zinc-200"
            title="Toggle Visibility"
          >
            {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>
          
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(layer.id); }}
            className="p-1 ml-1 text-zinc-600 hover:text-red-400"
            title="Delete Layer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-1 pl-6">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500 w-8 shrink-0">Depth</span>
        <input
          type="range"
          min="0"
          max="10"
          step="0.1"
          value={layer.depth}
          onChange={(e) => onUpdateDepth(layer.id, Number(e.target.value))}
          className="flex-1 h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
          // Stop propagation and disable drag on parent
          onMouseEnter={() => setIsControlInteraction(true)}
          onMouseLeave={() => setIsControlInteraction(false)}
          onPointerDown={(e) => {
             setIsControlInteraction(true);
             e.stopPropagation();
          }}
          onPointerUp={() => setIsControlInteraction(false)}
          onClick={(e) => e.stopPropagation()} 
          onMouseDown={(e) => e.stopPropagation()} 
          onTouchStart={(e) => e.stopPropagation()}
        />
        <span className="text-[10px] text-zinc-400 w-6 text-right shrink-0 font-mono">
          {Number(layer.depth).toFixed(1)}
        </span>
      </div>
    </div>
  );
};

export default LayerItem;