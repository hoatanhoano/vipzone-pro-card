
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { 
  Upload, 
  Settings, 
  Users, 
  Download, 
  Eye, 
  EyeOff, 
  Undo2, 
  Redo2, 
  Layout,
  Save,
  FileUp,
  ShieldCheck,
  Zap,
  Terminal,
  Cpu,
  Heart
} from 'lucide-react';
import Editor from './components/Editor.tsx';
import Sidebar from './components/Sidebar.tsx';
import GuestList from './components/GuestList.tsx';
import Exporter from './components/Exporter.tsx';
import { AppState, Placeholder, GuestData, FrameShape, Alignment } from './types.ts';
import { DEFAULT_PLACEHOLDERS } from './constants.tsx';

const MAX_TEXT_LAYERS = 3;
const MAX_IMAGE_LAYERS = 1;
const HISTORY_LIMIT = 30;

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'design' | 'guests' | 'export'>('design');
  const [previewEnabled, setPreviewEnabled] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [state, setState] = useState<AppState>({
    designName: 'VIPZONE PRO CARD STUDIO',
    templateImage: null,
    templateDimensions: { width: 0, height: 0 },
    placeholders: [],
    guests: [],
    selectedPlaceholderId: null,
    isGenerating: false,
    progress: 0,
    zoom: 1,
  });

  const [past, setPast] = useState<AppState[]>([]);
  const [future, setFuture] = useState<AppState[]>([]);

  const saveToHistory = useCallback((currentState: AppState) => {
    setPast(prev => [...prev.slice(-(HISTORY_LIMIT - 1)), currentState]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);
    setFuture(prev => [state, ...prev]);
    setPast(newPast);
    setState(previous);
  }, [past, state]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    const newFuture = future.slice(1);
    setPast(prev => [...prev, state]);
    setFuture(newFuture);
    setState(next);
  }, [future, state]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
        else if ((e.key === 'z' && e.shiftKey) || e.key === 'y') { e.preventDefault(); redo(); }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      saveToHistory(state);
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          setState(prev => ({
            ...prev,
            templateImage: event.target?.result as string,
            templateDimensions: { width: img.width, height: img.height },
            placeholders: prev.placeholders.length > 0 ? prev.placeholders : [DEFAULT_PLACEHOLDERS[0]],
            zoom: 1
          }));
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const updatePlaceholder = (updated: Placeholder, skipHistory = false) => {
    if (!skipHistory) saveToHistory(state);
    setState(prev => ({
      ...prev,
      placeholders: prev.placeholders.map(p => p.id === updated.id ? updated : p)
    }));
  };

  const addTextPlaceholder = () => {
    const textCount = state.placeholders.filter(p => p.type === 'text').length;
    if (textCount >= MAX_TEXT_LAYERS) return;
    
    saveToHistory(state);
    const id = `text-${Date.now()}`;
    const newP: Placeholder = {
      id,
      type: 'text',
      name: `Lớp chữ ${textCount + 1}`,
      defaultText: textCount === 0 ? 'Họ và Tên' : 'Thông tin phụ',
      x: state.templateDimensions.width / 4 || 100,
      y: (state.templateDimensions.height / 2) + (textCount * 60) || 200,
      width: 400,
      height: 80,
      fontSize: 48,
      fontFamily: 'Inter',
      color: '#f0b90b',
      textAlign: Alignment.CENTER,
      lineHeight: 1.2,
      uppercase: false,
      fontWeight: 'bold',
      fontStyle: 'normal',
      textDecoration: 'none',
      strokeEnabled: false,
      strokeColor: '#000000',
      strokeWidth: 2,
    };
    setState(prev => ({ ...prev, placeholders: [...prev.placeholders, newP], selectedPlaceholderId: id }));
  };

  const addImagePlaceholder = () => {
    const imgCount = state.placeholders.filter(p => p.type === 'image').length;
    if (imgCount >= MAX_IMAGE_LAYERS) return;

    saveToHistory(state);
    const id = `img-${Date.now()}`;
    const newP: Placeholder = {
      id,
      type: 'image',
      name: `Ảnh khách`,
      defaultImage: null,
      x: state.templateDimensions.width / 3 || 150,
      y: state.templateDimensions.height / 4 || 150,
      width: 250,
      height: 250,
      shape: FrameShape.SQUARE,
      borderRadius: 0,
      borderWidth: 2,
      borderColor: '#f0b90b'
    };
    setState(prev => ({ ...prev, placeholders: [...prev.placeholders, newP], selectedPlaceholderId: id }));
  };

  const deletePlaceholder = (id: string) => {
    saveToHistory(state);
    setState(prev => ({
      ...prev,
      placeholders: prev.placeholders.filter(p => p.id !== id),
      selectedPlaceholderId: prev.selectedPlaceholderId === id ? null : prev.selectedPlaceholderId
    }));
  };

  const setGuests = (guests: GuestData[]) => {
    setState(prev => ({ ...prev, guests }));
  };

  const saveConfig = () => {
    const configData = JSON.stringify(state.placeholders, null, 2);
    const blob = new Blob([configData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vipzone_config_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const loadedPlaceholders = JSON.parse(event.target?.result as string);
        if (Array.isArray(loadedPlaceholders)) {
          saveToHistory(state);
          setState(prev => ({
            ...prev,
            placeholders: loadedPlaceholders,
            selectedPlaceholderId: null
          }));
        }
      } catch (err) {
        alert("Cấu hình không hợp lệ.");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex flex-col h-screen relative overflow-hidden bg-[#0b0e11] text-[#eaecef]">
      <header className="h-20 flex items-center justify-between px-10 shrink-0 z-50 border-b border-[#f0b90b]/20 shadow-[0_0_50px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-12">
          <div className="flex items-center gap-5">
            <div className="relative group">
              <div className="absolute inset-0 bg-[#f0b90b] blur-xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
              <div className="bg-[#f0b90b] p-3 rounded-2xl shadow-[0_0_20px_rgba(240,185,11,0.5)] animate-pulse relative z-10 border border-[#f0b90b]/40">
                <ShieldCheck className="text-black w-7 h-7" />
              </div>
            </div>
            <div>
              <h1 className="text-lg font-black text-white leading-none tracking-[0.15em]">
                VIPZONE <span className="text-[#f0b90b]">PRO CARD</span>
              </h1>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[9px] text-[#f0b90b] font-black uppercase tracking-[0.4em] italic opacity-90">AUTHORIZED ACCESS ONLY</span>
                <div className="w-1 h-1 bg-[#f0b90b] rounded-full animate-ping"></div>
              </div>
            </div>
          </div>
          
          <div className="hidden lg:flex items-center gap-4">
            <div className="flex items-center gap-1.5 bg-black/40 p-1.5 rounded-xl border border-white/10">
              <button onClick={undo} disabled={past.length === 0} className={`p-2.5 rounded-lg transition-all ${past.length > 0 ? 'text-[#f0b90b] hover:bg-[#f0b90b]/10 hover:scale-105' : 'text-[#474d57] cursor-not-allowed'}`} title="Undo (Ctrl+Z)"><Undo2 className="w-5 h-5" /></button>
              <button onClick={redo} disabled={future.length === 0} className={`p-2.5 rounded-lg transition-all ${future.length > 0 ? 'text-[#f0b90b] hover:bg-[#f0b90b]/10 hover:scale-105' : 'text-[#474d57] cursor-not-allowed'}`} title="Redo (Ctrl+Y)"><Redo2 className="w-5 h-5" /></button>
            </div>
            
            <div className="flex items-center gap-2 bg-black/40 p-1.5 rounded-xl border border-white/10">
              <button onClick={saveConfig} className="p-2.5 rounded-lg text-[#eaecef] hover:text-[#f0b90b] transition-all flex items-center gap-3 px-5 hover:bg-white/5 group">
                <Save className="w-4 h-4 group-hover:scale-110" />
                <span className="text-[11px] font-black uppercase tracking-widest">Backup Model</span>
              </button>
              <div className="w-px h-6 bg-white/10" />
              <button onClick={() => fileInputRef.current?.click()} className="p-2.5 rounded-lg text-[#eaecef] hover:text-[#f0b90b] transition-all flex items-center gap-3 px-5 hover:bg-white/5 group">
                <FileUp className="w-4 h-4 group-hover:scale-110" />
                <span className="text-[11px] font-black uppercase tracking-widest">Load Source</span>
                <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleLoadConfig} />
              </button>
            </div>
          </div>
        </div>

        <nav className="flex items-center bg-black/40 p-1.5 rounded-2xl mx-6 border border-white/10 shadow-inner">
          {[
            { id: 'design', label: 'WORKSTATION', icon: <Settings className="w-4 h-4" /> },
            { id: 'guests', label: 'DATABASE', icon: <Users className="w-4 h-4" /> },
            { id: 'export', label: 'EXECUTE', icon: <Download className="w-4 h-4" /> }
          ].map((tab) => (
            <button 
              key={tab.id}
              onClick={() => { setActiveTab(tab.id as any); setPreviewEnabled(false); }}
              className={`flex items-center gap-3 px-8 py-3 rounded-xl text-[11px] font-black uppercase tracking-[0.2em] transition-all relative ${activeTab === tab.id ? 'bg-[#f0b90b] text-black shadow-[0_0_20px_rgba(240,185,11,0.3)]' : 'text-[#929aa5] hover:text-white hover:bg-white/5'}`}
            >
              {tab.icon}
              {tab.label}
              {activeTab === tab.id && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-[#f0b90b] rounded-full"></div>}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-8">
          {activeTab === 'design' && state.templateImage && (
            <button 
              onClick={() => { setPreviewEnabled(!previewEnabled); if (!previewEnabled) setState(prev => ({ ...prev, zoom: 1 })); }}
              className={`flex items-center gap-3 px-7 py-3 rounded-xl border text-[11px] font-black uppercase tracking-[0.2em] transition-all btn-tech ${previewEnabled ? 'bg-[#f0b90b] border-[#f0b90b] text-black shadow-[0_0_20px_rgba(240,185,11,0.3)]' : 'bg-transparent border-[#f0b90b]/30 text-[#f0b90b] hover:bg-[#f0b90b]/10'}`}
            >
              {previewEnabled ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
              {previewEnabled ? 'LIVESTREAM' : 'ENCODER'}
            </button>
          )}
          <div className="flex flex-col text-right border-l border-white/10 pl-8">
            <span className="text-xs font-black text-[#f0b90b] uppercase tracking-[0.15em]">{state.designName}</span>
            <div className="flex items-center justify-end gap-2 mt-1">
               <Cpu className="w-3 h-3 text-[#929aa5]" />
               <span className="text-[9px] font-bold text-[#929aa5] uppercase tracking-widest">{state.guests.length} NODES SYNCED</span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden bg-[#0b0e11]">
        {!state.templateImage ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 relative">
             <div className="max-w-xl w-full text-center space-y-12 animate-in fade-in zoom-in duration-1000 relative z-10">
                <div className="relative inline-block">
                   <div className="absolute inset-0 bg-[#f0b90b]/20 blur-[100px] rounded-full opacity-60 animate-pulse" />
                   <div className="relative w-40 h-40 bg-[#181a20] border-2 border-[#f0b90b]/40 text-[#f0b90b] rounded-[4rem] flex items-center justify-center mx-auto shadow-2xl backdrop-blur-2xl group cursor-pointer hover:scale-110 transition-transform duration-500">
                     <Terminal className="w-16 h-16 group-hover:animate-bounce" />
                     <div className="absolute -top-2 -right-2 bg-[#f0b90b] text-black text-[10px] font-black px-2 py-1 rounded">V.2.5</div>
                   </div>
                </div>
                
                <div className="space-y-6">
                   <h3 className="text-7xl font-black text-white tracking-tighter uppercase leading-none">
                     VIPZONE <span className="text-[#f0b90b]">PRO CARD</span>
                   </h3>
                   <div className="flex items-center justify-center gap-4">
                      <div className="h-px w-12 bg-white/10"></div>
                      <p className="text-[#929aa5] text-sm font-medium uppercase tracking-[0.4em] italic">
                        Digital Identity Matrix System
                      </p>
                      <div className="h-px w-12 bg-white/10"></div>
                   </div>
                   <p className="text-[#474d57] text-[11px] leading-relaxed max-w-sm mx-auto font-bold uppercase tracking-[0.2em]">
                      Hệ thống tạo thẻ định danh hàng loạt cho cộng đồng <span className="text-white">Vipzone.vn</span>. Giải pháp xử lý dữ liệu quy mô lớn với độ phân giải siêu cao.
                   </p>
                </div>

                <div className="relative pt-6 flex flex-col items-center gap-6">
                   <button className="w-full max-w-md bg-[#f0b90b] text-black px-16 py-6 rounded-3xl font-black text-xs uppercase tracking-[0.4em] shadow-[0_20px_40px_rgba(240,185,11,0.25)] hover:bg-[#f0b90b] hover:-translate-y-2 transition-all group btn-tech">
                     <div className="flex items-center justify-center gap-4">
                        <Upload className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                        INITIATE TEMPLATE LOADING
                     </div>
                   </button>
                   <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleImageUpload} />
                   
                   <p className="text-[9px] font-black text-[#474d57] uppercase tracking-[0.5em] animate-pulse">Waiting for system input...</p>
                </div>
             </div>
          </div>
        ) : (
          <div className="flex-1 flex overflow-hidden">
            {activeTab === 'design' && (
              <>
                <div className="flex-1 relative overflow-hidden flex items-center justify-center p-12 bg-[#0b0e11]">
                   <Editor 
                     state={state} 
                     setState={setState} 
                     updatePlaceholder={updatePlaceholder}
                     previewEnabled={previewEnabled}
                     onInteractionEnd={() => saveToHistory(state)}
                   />
                </div>
                <Sidebar 
                  state={state}
                  setState={setState}
                  placeholders={state.placeholders}
                  selectedId={state.selectedPlaceholderId}
                  setSelectedId={(id) => setState(prev => ({...prev, selectedPlaceholderId: id}))}
                  updatePlaceholder={updatePlaceholder}
                  addTextPlaceholder={addTextPlaceholder}
                  addImagePlaceholder={addImagePlaceholder}
                  deletePlaceholder={deletePlaceholder}
                  maxTextLayers={MAX_TEXT_LAYERS}
                  maxImageLayers={MAX_IMAGE_LAYERS}
                  previewEnabled={previewEnabled}
                  onStateChangeRequested={() => saveToHistory(state)}
                />
              </>
            )}

            {activeTab === 'guests' && (
              <div className="flex-1 overflow-hidden bg-[#0b0e11]">
                 <GuestList 
                   guests={state.guests} 
                   setGuests={setGuests} 
                   placeholders={state.placeholders}
                 />
              </div>
            )}

            {activeTab === 'export' && (
              <div className="flex-1 overflow-auto flex justify-center p-10 bg-[#0b0e11]">
                <div className="w-full max-w-[1800px]">
                  <Exporter state={state} setState={setState} />
                </div>
              </div>
            )}
          </div>
        )}
      </main>
      
      {/* Footer Status Bar */}
      <footer className="h-8 bg-[#181a20] border-t border-white/5 px-10 flex items-center justify-between z-50 text-[#474d57]">
         <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
               <div className="w-1.5 h-1.5 bg-[#f0b90b] rounded-full animate-pulse"></div>
               <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#f0b90b]">System Operational</span>
            </div>
            <div className="flex items-center gap-2 border-l border-white/10 pl-6">
               <span className="text-[9px] font-black uppercase tracking-[0.2em]">Buffer: {past.length}/30</span>
            </div>
         </div>
         <div className="flex items-center gap-6">
            <span className="text-[9px] font-black uppercase tracking-[0.2em]">Node-ID: {Math.random().toString(36).substr(2, 9).toUpperCase()}</span>
            <span className="text-[9px] font-black uppercase tracking-[0.2em]">Vipzone.vn © 2025</span>
         </div>
      </footer>

      {/* Scrolling Information Bar (Marquee) */}
      <div className="h-8 bg-black/80 border-t border-[#f0b90b]/20 flex items-center overflow-hidden z-[60] relative">
         <div className="absolute left-0 top-0 bottom-0 bg-black px-4 flex items-center z-10 border-r border-[#f0b90b]/30">
            <Terminal className="w-3 h-3 text-[#f0b90b]" />
         </div>
         <div className="marquee-content px-10">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#929aa5]">
               <span className="text-[#f0b90b] mr-8">Chào mừng bạn đến với VIPZONE PRO CARD</span> 
               Tiện ích phát triển bởi <span className="text-white">Admin Vipzone.Vn – Nguyễn Chí Trọng Nghĩa</span>. Góp ý liên hệ qua Zalo: <span className="text-[#f0b90b]">098.9999.884</span> . Các bạn cũng có thể Donate cho admin tại <a href="https://www.vipzone.vn/donate" target="_blank" rel="noopener noreferrer" className="text-[#f0b90b] hover:underline underline-offset-4 flex inline-flex items-center gap-1.5 bg-[#f0b90b]/10 px-2 py-0.5 rounded-md border border-[#f0b90b]/20 ml-2">Đây <Heart className="w-3 h-3 fill-current" /></a>
            </p>
         </div>
      </div>
    </div>
  );
};

export default App;
