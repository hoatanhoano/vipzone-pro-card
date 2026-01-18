
import React from 'react';
import { 
  Type, 
  Trash2, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  Square,
  Circle,
  Image as ImageIcon,
  Layers,
  Upload,
  ChevronDown,
  Plus,
  Bold,
  Italic,
  Underline,
  CaseSensitive,
  Pipette,
  Hash,
  Sparkles
} from 'lucide-react';
import { AppState, Placeholder, Alignment, FrameShape } from '../types';
import { AVAILABLE_FONTS, COLOR_PRESETS } from '../constants';

interface SidebarProps {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  placeholders: Placeholder[];
  selectedId: string | null;
  setSelectedId: (id: string) => void;
  updatePlaceholder: (updated: Placeholder, skipHistory?: boolean) => void;
  addTextPlaceholder: () => void;
  addImagePlaceholder: () => void;
  deletePlaceholder: (id: string) => void;
  maxTextLayers: number;
  maxImageLayers: number;
  previewEnabled?: boolean;
  onStateChangeRequested: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  state,
  setState,
  placeholders,
  selectedId,
  setSelectedId,
  updatePlaceholder,
  addTextPlaceholder,
  addImagePlaceholder,
  deletePlaceholder,
  maxTextLayers,
  maxImageLayers,
  previewEnabled = false,
  onStateChangeRequested
}) => {
  const selected = placeholders.find(p => p.id === selectedId);
  const textCount = placeholders.filter(p => p.type === 'text').length;
  const imageCount = placeholders.filter(p => p.type === 'image').length;

  const handleDefaultImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selected || selected.type !== 'image') return;
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        onStateChangeRequested();
        updatePlaceholder({ ...selected, defaultImage: event.target?.result as string }, true);
      };
      reader.readAsDataURL(file);
    }
  };

  const ColorPickerSection = ({ label, currentColor, onChange }: { label: string, currentColor: string, onChange: (color: string) => void }) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.2em]">{label}</label>
        <div className="flex items-center gap-2 px-1.5 py-0.5 bg-[#0b0e11] border border-[#474d57] rounded-lg">
          <Hash className="w-2.5 h-2.5 text-[#f0b90b]" />
          <input 
            type="text" 
            value={currentColor.replace('#', '')} 
            onChange={(e) => {
              const val = e.target.value;
              if (/^[0-9A-Fa-f]{0,6}$/.test(val)) {
                onChange(`#${val}`);
              }
            }}
            className="w-12 bg-transparent text-[9px] font-mono font-bold text-[#eaecef] outline-none uppercase"
            maxLength={6}
          />
        </div>
      </div>
      
      <div className="grid grid-cols-6 gap-1">
        {COLOR_PRESETS.map(c => (
          <button 
            key={c} 
            onClick={() => onChange(c)} 
            className={`w-full aspect-square rounded-md border transition-all active:scale-90 ${currentColor.toLowerCase() === c.toLowerCase() ? 'border-[#f0b90b] scale-105 shadow-[0_0_8px_rgba(240,185,11,0.3)]' : 'border-transparent hover:scale-105'}`} 
            style={{ backgroundColor: c }} 
          />
        ))}
        <div className="relative w-full aspect-square rounded-md border border-[#474d57] overflow-hidden flex items-center justify-center bg-[#2b3139] hover:border-[#f0b90b] transition-colors">
          <Pipette className="w-2.5 h-2.5 text-[#f0b90b]" />
          <input 
            type="color" 
            value={currentColor.startsWith('#') && currentColor.length === 7 ? currentColor : '#000000'} 
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer scale-150"
          />
        </div>
      </div>
    </div>
  );

  if (previewEnabled) return <div className="w-80 sidebar-panel shrink-0" />;

  return (
    <aside className="w-80 sidebar-panel shrink-0 overflow-y-auto z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.5)]">
      <div className="p-4 space-y-4 pb-8">
        {/* Layer Selection */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
               <Layers className="w-3.5 h-3.5 text-[#f0b90b]" />
               <h3 className="text-[10px] font-black text-[#eaecef] uppercase tracking-[0.2em]">Cấu Trúc Lớp</h3>
            </div>
            <div className="flex gap-1.5">
               <button 
                 onClick={addTextPlaceholder} 
                 disabled={textCount >= maxTextLayers} 
                 className={`p-1 rounded-lg transition-all border ${textCount >= maxTextLayers ? 'border-[#2b3139] text-[#474d57]' : 'bg-[#f0b90b]/10 border-[#f0b90b]/20 text-[#f0b90b] hover:bg-[#f0b90b]/20'}`}
                 title="Thêm văn bản"
               >
                 <Plus className="w-3 h-3" />
               </button>
               <button 
                 onClick={addImagePlaceholder} 
                 disabled={imageCount >= maxImageLayers} 
                 className={`p-1 rounded-lg transition-all border ${imageCount >= maxImageLayers ? 'border-[#2b3139] text-[#474d57]' : 'bg-[#f0b90b]/10 border-[#f0b90b]/20 text-[#f0b90b] hover:bg-[#f0b90b]/20'}`}
                 title="Thêm hình ảnh"
               >
                 <ImageIcon className="w-3 h-3" />
               </button>
            </div>
          </div>
          <div className="space-y-1">
            {placeholders.map((p) => (
              <div 
                key={p.id} 
                onClick={() => setSelectedId(p.id)} 
                className={`group flex items-center justify-between px-2.5 py-2 rounded-xl cursor-pointer transition-all border ${selectedId === p.id ? 'bg-[#f0b90b] border-[#f0b90b] text-[#0b0e11] shadow-[0_0_15px_rgba(240,185,11,0.2)]' : 'bg-[#181a20]/60 border-[#2b3139] text-[#929aa5] hover:border-[#474d57] hover:bg-[#181a20]'}`}
              >
                <div className="flex items-center gap-2">
                  {p.type === 'text' ? <Type className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
                  <span className="text-[9px] font-black uppercase tracking-wider truncate max-w-[150px]">{p.name}</span>
                </div>
                <button onClick={(e) => { e.stopPropagation(); deletePlaceholder(p.id); }} className={`opacity-0 group-hover:opacity-100 transition-all ${selectedId === p.id ? 'text-[#0b0e11]/50 hover:text-[#0b0e11]' : 'text-[#474d57] hover:text-[#f6465d]'}`}><Trash2 className="w-3 h-3" /></button>
              </div>
            ))}
          </div>
        </div>

        {selected ? (
          <div className="space-y-4 pt-4 border-t border-white/5 animate-in slide-in-from-right-4 duration-300">
            {/* Identity */}
            <div className="space-y-1.5">
               <div className="flex items-center gap-1.5">
                 <Sparkles className="w-2.5 h-2.5 text-[#f0b90b]" />
                 <label className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.2em]">Tên Nhận Diện</label>
               </div>
               <input 
                 type="text" 
                 value={selected.name}
                 onChange={(e) => updatePlaceholder({...selected, name: e.target.value}, true)}
                 className="w-full px-3 py-2 bg-[#0b0e11] border border-[#2b3139] rounded-xl text-xs font-bold text-[#eaecef] outline-none focus:border-[#f0b90b] transition-all"
               />
            </div>

            {selected.type === 'text' ? (
              <>
                <div className="space-y-1.5">
                   <label className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.2em]">Nội Dung Văn Bản</label>
                   <textarea 
                     value={selected.defaultText}
                     onChange={(e) => updatePlaceholder({...selected, defaultText: e.target.value}, true)}
                     className="w-full px-3 py-2 bg-[#0b0e11] border border-[#2b3139] rounded-xl text-xs font-medium text-[#eaecef] outline-none min-h-[60px] resize-none focus:border-[#f0b90b] transition-all"
                   />
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.2em]">Phông Chữ</label>
                    <div className="relative">
                      <select value={selected.fontFamily} onChange={(e) => updatePlaceholder({...selected, fontFamily: e.target.value}, true)} className="w-full bg-[#0b0e11] text-[9px] font-black text-[#eaecef] p-2 rounded-xl border border-[#2b3139] appearance-none outline-none focus:border-[#f0b90b]">
                        {AVAILABLE_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                      </select>
                      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 text-[#474d57] pointer-events-none" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.2em]">Kích Cỡ</label>
                    <input type="number" value={selected.fontSize} onChange={(e) => updatePlaceholder({...selected, fontSize: Number(e.target.value)}, true)} className="w-full bg-[#0b0e11] text-center text-[#eaecef] font-black text-xs p-2 rounded-xl border border-[#2b3139] outline-none focus:border-[#f0b90b]" />
                  </div>
                </div>

                <div className="space-y-1.5">
                   <label className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.2em]">Định Dạng Font</label>
                   <div className="flex gap-1 p-1 bg-[#0b0e11] rounded-xl border border-[#2b3139]">
                      {[
                        { key: 'fontWeight', val: 'bold', normal: 'normal', icon: <Bold className="w-3 h-3" />, title: 'Đậm' },
                        { key: 'fontStyle', val: 'italic', normal: 'normal', icon: <Italic className="w-3 h-3" />, title: 'Nghiêng' },
                        { key: 'textDecoration', val: 'underline', normal: 'none', icon: <Underline className="w-3 h-3" />, title: 'Gạch chân' }
                      ].map((btn) => (
                        <button 
                          key={btn.key}
                          onClick={() => updatePlaceholder({...selected, [btn.key]: (selected as any)[btn.key] === btn.val ? btn.normal : btn.val}, true)}
                          className={`flex-1 flex justify-center py-1.5 rounded-lg transition-all ${((selected as any)[btn.key] === btn.val) ? 'bg-[#f0b90b] text-[#0b0e11]' : 'text-[#474d57] hover:text-[#eaecef]'}`}
                        >
                          {btn.icon}
                        </button>
                      ))}
                      <button 
                        onClick={() => updatePlaceholder({...selected, uppercase: !selected.uppercase}, true)}
                        className={`flex-1 flex justify-center py-1.5 rounded-lg transition-all ${selected.uppercase ? 'bg-[#f0b90b] text-[#0b0e11]' : 'text-[#474d57] hover:text-[#eaecef]'}`}
                      >
                        <CaseSensitive className="w-3 h-3" />
                      </button>
                   </div>
                </div>

                <div className="space-y-1.5">
                   <label className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.2em]">Căn Lề</label>
                   <div className="flex gap-1 p-1 bg-[#0b0e11] rounded-xl border border-[#2b3139]">
                      {[
                        { id: Alignment.LEFT, icon: <AlignLeft className="w-3 h-3" /> },
                        { id: Alignment.CENTER, icon: <AlignCenter className="w-3 h-3" /> },
                        { id: Alignment.RIGHT, icon: <AlignRight className="w-3 h-3" /> }
                      ].map(align => (
                        <button 
                          key={align.id}
                          onClick={() => updatePlaceholder({...selected, textAlign: align.id}, true)}
                          className={`flex-1 flex justify-center py-1.5 rounded-lg transition-all ${selected.textAlign === align.id ? 'bg-[#f0b90b] text-[#0b0e11]' : 'text-[#474d57] hover:text-[#eaecef]'}`}
                        >
                          {align.icon}
                        </button>
                      ))}
                   </div>
                </div>

                <ColorPickerSection 
                  label="Màu Sắc Văn Bản" 
                  currentColor={selected.color} 
                  onChange={(color) => updatePlaceholder({...selected, color}, true)} 
                />

                {/* Stroke Controls */}
                <div className="space-y-3 pt-3 border-t border-white/5">
                   <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <label className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.2em]">Viền Chữ (Stroke)</label>
                      </div>
                      <button 
                        onClick={() => updatePlaceholder({...selected, strokeEnabled: !selected.strokeEnabled}, true)}
                        className={`w-9 h-4.5 rounded-full relative transition-all duration-300 ${selected.strokeEnabled ? 'bg-[#f0b90b]' : 'bg-[#2b3139]'}`}
                      >
                        <div className={`absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full transition-all duration-300 ${selected.strokeEnabled ? 'left-5' : 'left-0.5'}`} />
                      </button>
                   </div>

                   {selected.strokeEnabled && (
                     <div className="space-y-3 animate-in fade-in slide-in-from-top-3 duration-300">
                        <ColorPickerSection 
                          label="Màu Đường Viền" 
                          currentColor={selected.strokeColor} 
                          onChange={(color) => updatePlaceholder({...selected, strokeColor: color}, true)} 
                        />

                        <div className="space-y-1">
                            <div className="flex justify-between text-[9px] font-black text-[#929aa5] uppercase tracking-widest">
                               <span>Độ Dày</span>
                               <span className="text-[#f0b90b]">{selected.strokeWidth}PX</span>
                            </div>
                            <input 
                              type="range" 
                              min="0" 
                              max="10" 
                              step="0.5"
                              value={selected.strokeWidth} 
                              onChange={(e) => updatePlaceholder({...selected, strokeWidth: Number(e.target.value)}, true)} 
                              className="w-full accent-[#f0b90b] cursor-pointer h-0.5 bg-[#1e2329] rounded-lg" 
                            />
                        </div>
                     </div>
                   )}
                </div>
              </>
            ) : (
              <>
                <div className="space-y-4">
                   <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.2em]">Ảnh Chân Dung Mặc Định</label>
                      <div className="relative h-28 bg-[#0b0e11] border-2 border-dashed border-[#2b3139] rounded-2xl overflow-hidden group hover:border-[#f0b90b]/40 transition-all flex flex-col items-center justify-center">
                         {selected.defaultImage ? (
                           <img src={selected.defaultImage} className="w-full h-full object-cover" />
                         ) : (
                           <div className="flex flex-col items-center gap-1.5 text-[#474d57]">
                             <Upload className="w-5 h-5 group-hover:text-[#f0b90b] transition-colors" />
                             <span className="text-[8px] font-black uppercase tracking-widest">Upload Resource</span>
                           </div>
                         )}
                         <input type="file" accept="image/*" onChange={handleDefaultImageUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                      </div>
                   </div>

                   <div className="space-y-3 pt-3 border-t border-white/5">
                      <label className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.2em]">Khung Hình Tài Sản</label>
                      <div className="flex gap-2">
                         <button 
                           onClick={() => updatePlaceholder({...selected, shape: FrameShape.SQUARE, borderRadius: 0}, true)} 
                           className={`flex-1 flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all border ${selected.shape === FrameShape.SQUARE ? 'bg-[#f0b90b] text-[#0b0e11] border-[#f0b90b] shadow-[0_0_15px_rgba(240,185,11,0.2)]' : 'bg-[#0b0e11] text-[#474d57] border-[#2b3139]'}`}
                         >
                           <Square className="w-4 h-4" />
                           <span className="text-[8px] font-black tracking-widest">SQUARE</span>
                         </button>
                         <button 
                           onClick={() => updatePlaceholder({...selected, shape: FrameShape.CIRCLE, borderRadius: 0}, true)} 
                           className={`flex-1 flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all border ${selected.shape === FrameShape.CIRCLE ? 'bg-[#f0b90b] text-[#0b0e11] border-[#f0b90b] shadow-[0_0_15px_rgba(240,185,11,0.2)]' : 'bg-[#0b0e11] text-[#474d57] border-[#2b3139]'}`}
                         >
                           <Circle className="w-4 h-4" />
                           <span className="text-[8px] font-black tracking-widest">CIRCLE</span>
                         </button>
                      </div>
                   </div>

                   <div className="space-y-1 pt-2">
                        <div className="flex justify-between text-[9px] font-black text-[#929aa5] uppercase tracking-widest">
                          <span>Độ Dày Viền Khung</span>
                          <span className="text-[#f0b90b]">{selected.borderWidth}PX</span>
                        </div>
                        <input type="range" min="0" max="15" value={selected.borderWidth} onChange={(e) => updatePlaceholder({...selected, borderWidth: Number(e.target.value)}, true)} className="w-full accent-[#f0b90b] cursor-pointer h-0.5 bg-[#1e2329] rounded-lg" />
                   </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 opacity-30 space-y-3">
            <div className="relative">
              <div className="absolute inset-0 bg-[#f0b90b]/20 blur-xl rounded-full" />
              <Layers className="w-10 h-10 text-[#f0b90b] relative z-10" />
            </div>
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-center text-[#eaecef] leading-loose">
              Chọn một đối tượng<br/>để cấu hình tham số
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
