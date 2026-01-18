
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { AppState, Placeholder, FrameShape } from '../types';

interface EditorProps {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  updatePlaceholder: (updated: Placeholder, skipHistory?: boolean) => void;
  previewEnabled: boolean;
  onInteractionEnd?: () => void;
}

type InteractionMode = 'none' | 'move' | 'resize-nw' | 'resize-ne' | 'resize-sw' | 'resize-se';

const Editor: React.FC<EditorProps> = ({ state, setState, updatePlaceholder, previewEnabled, onInteractionEnd }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [baseScale, setBaseScale] = useState(1);
  const [interaction, setInteraction] = useState<{
    id: string;
    mode: InteractionMode;
    startX: number;
    startY: number;
    initialP: Placeholder;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current || !state.templateDimensions.width) return;
    const padding = 60;
    const availableWidth = containerRef.current.clientWidth - padding;
    const availableHeight = containerRef.current.clientHeight - padding;
    const scaleX = availableWidth / state.templateDimensions.width;
    const scaleY = availableHeight / state.templateDimensions.height;
    setBaseScale(Math.min(scaleX, scaleY));
  }, [state.templateDimensions, state.zoom]);

  const finalScale = baseScale * state.zoom;

  const startInteraction = (e: React.MouseEvent, p: Placeholder, mode: InteractionMode) => {
    if (previewEnabled) return; 
    e.preventDefault();
    e.stopPropagation();
    setState(prev => ({ ...prev, selectedPlaceholderId: p.id }));
    setInteraction({
      id: p.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      initialP: { ...p }
    });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!interaction || !containerRef.current) return;
    const dx = (e.clientX - interaction.startX) / finalScale;
    const dy = (e.clientY - interaction.startY) / finalScale;
    const { initialP, mode } = interaction;
    const updated = { ...initialP };

    switch (mode) {
      case 'move': updated.x = initialP.x + dx; updated.y = initialP.y + dy; break;
      case 'resize-nw': 
        updated.x = initialP.x + dx; updated.y = initialP.y + dy; 
        updated.width = Math.max(50, initialP.width - dx); updated.height = Math.max(20, initialP.height - dy); 
        break;
      case 'resize-se': 
        updated.width = Math.max(50, initialP.width + dx); updated.height = Math.max(20, initialP.height + dy); 
        break;
      case 'resize-ne': 
        updated.y = initialP.y + dy; updated.width = Math.max(50, initialP.width + dx); updated.height = Math.max(20, initialP.height - dy); 
        break;
      case 'resize-sw': 
        updated.x = initialP.x + dx; updated.width = Math.max(50, initialP.width - dx); updated.height = Math.max(20, initialP.height + dy); 
        break;
    }
    updatePlaceholder(updated, true);
  }, [interaction, finalScale, updatePlaceholder]);

  const stopInteraction = useCallback(() => {
    if (interaction && onInteractionEnd) onInteractionEnd();
    setInteraction(null);
  }, [interaction, onInteractionEnd]);

  useEffect(() => {
    if (interaction) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', stopInteraction);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopInteraction);
    };
  }, [interaction, handleMouseMove, stopInteraction]);

  const getPreviewContent = (p: Placeholder) => {
    const guest = state.guests[0];
    if (p.type === 'text') {
      return (previewEnabled && guest) ? (guest[p.name] || p.defaultText) : (p.defaultText || `[${p.name}]`);
    } else {
      const imgSource = (previewEnabled && guest && guest[p.name]) ? guest[p.name] : p.defaultImage;
      const radius = p.shape === FrameShape.CIRCLE ? '50%' : '0px';
      return imgSource ? (
        <img src={imgSource} className="w-full h-full object-cover" style={{ borderRadius: radius }} alt="Preview" />
      ) : (
        <div className="w-full h-full bg-[#181a20] flex items-center justify-center text-[10px] text-[#474d57] font-black uppercase tracking-widest" style={{ borderRadius: radius }}>
          {p.name}
        </div>
      );
    }
  };

  return (
    <div ref={containerRef} className="w-full h-full relative flex items-center justify-center select-none overflow-auto scrollbar-hide p-20 bg-[#0b0e11]">
      <div 
        className="template-canvas relative bg-black origin-center border border-white/10"
        style={{
          width: state.templateDimensions.width * finalScale,
          height: state.templateDimensions.height * finalScale,
          backgroundImage: `url(${state.templateImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          boxShadow: '0 50px 100px -20px rgba(0, 0, 0, 0.9)'
        }}
      >
        {/* Radar Line Effect */}
        {!previewEnabled && (
          <div className="absolute top-0 left-0 w-full h-[1px] bg-[#f0b90b]/20 shadow-[0_0_15px_#f0b90b] animate-[radar_4s_linear_infinite]" />
        )}

        <style>{`
          @keyframes radar {
            0% { top: 0; }
            100% { top: 100%; }
          }
        `}</style>

        {state.placeholders.map((p) => {
          const isSelected = state.selectedPlaceholderId === p.id;
          const borderRadius = p.type === 'image' ? (p.shape === FrameShape.CIRCLE ? '50%' : '0px') : '0px';

          return (
            <div
              key={p.id}
              onMouseDown={(e) => startInteraction(e, p, 'move')}
              className={`absolute transition-all duration-75 ${
                previewEnabled ? 'border-transparent' : 
                isSelected ? 'z-10 bg-white/5 ring-1 ring-[#f0b90b]/30' : 
                'border border-dashed border-[#474d57] hover:border-[#f0b90b]/40 cursor-move'
              } overflow-visible`}
              style={{
                left: p.x * finalScale,
                top: p.y * finalScale,
                width: p.width * finalScale,
                height: p.height * finalScale,
                borderRadius: borderRadius
              }}
            >
              {/* Pro Targeting Brackets for Selection */}
              {!previewEnabled && isSelected && (
                <>
                  <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-[#f0b90b]" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-[#f0b90b]" />
                  <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-[#f0b90b]" />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-[#f0b90b]" />
                  
                  {/* Resize Handles */}
                  <div onMouseDown={(e) => startInteraction(e, p, 'resize-nw')} className="absolute -top-2 -left-2 w-4 h-4 bg-[#f0b90b] rounded-sm z-20 cursor-nw-resize shadow-lg flex items-center justify-center"><div className="w-1 h-1 bg-black rounded-full" /></div>
                  <div onMouseDown={(e) => startInteraction(e, p, 'resize-ne')} className="absolute -top-2 -right-2 w-4 h-4 bg-[#f0b90b] rounded-sm z-20 cursor-ne-resize shadow-lg flex items-center justify-center"><div className="w-1 h-1 bg-black rounded-full" /></div>
                  <div onMouseDown={(e) => startInteraction(e, p, 'resize-sw')} className="absolute -bottom-2 -left-2 w-4 h-4 bg-[#f0b90b] rounded-sm z-20 cursor-sw-resize shadow-lg flex items-center justify-center"><div className="w-1 h-1 bg-black rounded-full" /></div>
                  <div onMouseDown={(e) => startInteraction(e, p, 'resize-se')} className="absolute -bottom-2 -right-2 w-4 h-4 bg-[#f0b90b] rounded-sm z-20 cursor-se-resize shadow-lg flex items-center justify-center"><div className="w-1 h-1 bg-black rounded-full" /></div>
                </>
              )}

              {p.type === 'text' ? (
                <span 
                  className="px-2 pointer-events-none w-full break-words flex items-center justify-center h-full font-bold"
                  style={{
                    fontSize: p.fontSize * finalScale,
                    fontFamily: p.fontFamily,
                    textAlign: p.textAlign as any,
                    textTransform: p.uppercase ? 'uppercase' : 'none',
                    fontWeight: p.fontWeight,
                    fontStyle: p.fontStyle,
                    textDecoration: p.textDecoration,
                    lineHeight: p.lineHeight,
                    color: p.color,
                    WebkitTextStroke: p.strokeEnabled ? `${p.strokeWidth * finalScale}px ${p.strokeColor}` : 'unset',
                    paintOrder: 'stroke fill',
                    textShadow: isSelected ? `0 0 10px ${p.color}44` : 'none'
                  }}
                >
                  {getPreviewContent(p)}
                </span>
              ) : (
                <div 
                  className="w-full h-full pointer-events-none relative shadow-2xl" 
                  style={{ 
                    border: p.borderWidth > 0 ? `${p.borderWidth * finalScale}px solid ${p.borderColor}` : 'none', 
                    borderRadius: borderRadius, 
                    overflow: 'hidden' 
                  }}
                >
                  {getPreviewContent(p)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Editor;
