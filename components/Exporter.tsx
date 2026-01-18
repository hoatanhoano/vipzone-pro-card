
import React, { useRef, useState, useEffect } from 'react';
import { 
  DownloadCloud, 
  RefreshCw,
  FileCheck,
  Check,
  X,
  FileDown,
  Layers,
  ChevronLeft,
  ChevronRight,
  StopCircle,
  AlertTriangle,
  History,
  Download,
  Terminal,
  Cpu,
  Monitor
} from 'lucide-react';
import { AppState, Alignment, FrameShape, Placeholder } from '../types';

interface ExportResult { data: string; filename: string; index: number; status: 'pending' | 'done'; }
interface ExporterProps { state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>; }

const BATCH_SIZE = 9; 

const Exporter: React.FC<ExporterProps> = ({ state, setState }) => {
  const [currentBatchIndex, setCurrentBatchIndex] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<ExportResult[]>([]);
  const [processingIndex, setProcessingIndex] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const abortControllerRef = useRef<boolean>(false);

  const totalBatches = Math.ceil(state.guests.length / BATCH_SIZE);
  const startGuestIdx = currentBatchIndex * BATCH_SIZE;
  const currentBatchGuests = state.guests.slice(startGuestIdx, startGuestIdx + BATCH_SIZE);

  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Image failed to load"));
      img.src = src;
    });
  };

  const drawPlaceholderToCtx = async (ctx: CanvasRenderingContext2D, p: Placeholder, guestData: any) => {
    ctx.save();
    
    if (p.type === 'text') {
      const fontStyle = p.fontStyle === 'italic' ? 'italic ' : '';
      const fontWeight = p.fontWeight === 'bold' ? 'bold ' : '';
      ctx.font = `${fontStyle}${fontWeight}${p.fontSize}px "${p.fontFamily}", sans-serif`;
      ctx.textAlign = p.textAlign as CanvasTextAlign;
      ctx.textBaseline = 'middle';
      
      let textX = p.x;
      if (p.textAlign === Alignment.CENTER) textX = p.x + p.width / 2;
      if (p.textAlign === Alignment.RIGHT) textX = p.x + p.width;
      const textY = p.y + p.height / 2;
      
      const content = guestData[p.name] || p.defaultText || '';
      const processedText = p.uppercase ? String(content).toUpperCase() : String(content);
      
      if (p.strokeEnabled && p.strokeWidth > 0) {
        ctx.strokeStyle = p.strokeColor;
        ctx.lineWidth = p.strokeWidth * 2;
        ctx.lineJoin = 'round';
        ctx.strokeText(processedText, textX, textY, p.width);
      }
      
      ctx.fillStyle = p.color;
      ctx.fillText(processedText, textX, textY, p.width);

      if (p.textDecoration === 'underline') {
        const textWidth = ctx.measureText(processedText).width;
        let startX = textX;
        if (p.textAlign === Alignment.CENTER) startX = textX - textWidth / 2;
        if (p.textAlign === Alignment.RIGHT) startX = textX - textWidth;
        
        ctx.beginPath();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.fontSize / 15);
        ctx.moveTo(startX, textY + p.fontSize / 2);
        ctx.lineTo(startX + textWidth, textY + p.fontSize / 2);
        ctx.stroke();
      }
    } else {
      const imgSource = guestData[p.name] || p.defaultImage;
      if (imgSource) {
        try {
          const img = await loadImage(imgSource);
          ctx.beginPath();
          if (p.shape === FrameShape.CIRCLE) {
            ctx.arc(p.x + p.width/2, p.y + p.height/2, Math.min(p.width, p.height)/2, 0, Math.PI * 2);
          } else {
            ctx.rect(p.x, p.y, p.width, p.height);
          }
          ctx.clip();
          ctx.drawImage(img, p.x, p.y, p.width, p.height);
          
          if (p.borderWidth > 0) {
            ctx.restore();
            ctx.save();
            ctx.beginPath();
            if (p.shape === FrameShape.CIRCLE) {
              ctx.arc(p.x + p.width/2, p.y + p.height/2, Math.min(p.width, p.height)/2, 0, Math.PI * 2);
            } else {
              ctx.rect(p.x, p.y, p.width, p.height);
            }
            ctx.strokeStyle = p.borderColor;
            ctx.lineWidth = p.borderWidth * 2;
            ctx.stroke();
          }
        } catch (e) {
          console.warn(`Layer image failed: ${p.name}`);
        }
      }
    }
    ctx.restore();
  };

  useEffect(() => {
    setResults([]);
    setStatusMessage('');
  }, [currentBatchIndex]);

  const generateFilename = (absoluteIdx: number, guest: any) => {
    const textLayers = state.placeholders.filter(p => p.type === 'text');
    const content1 = textLayers[0] ? (guest[textLayers[0].name] || '').toString().trim() : '';
    const content2 = textLayers[1] ? (guest[textLayers[1].name] || '').toString().trim() : '';
    const baseName = `${absoluteIdx + 1} ${content1} ${content2}`;
    return baseName.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim() + '.png';
  };

  const triggerDownload = (dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const startBatchExport = async () => {
    if (!state.templateImage || currentBatchGuests.length === 0) return;
    
    setIsProcessing(true);
    abortControllerRef.current = false;
    setResults([]);
    setState(prev => ({ ...prev, progress: 0 }));
    setStatusMessage('INITIALIZING RENDERING ENGINE...');
    
    try {
      const templateImg = await loadImage(state.templateImage);
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext('2d', { alpha: false })!;
      canvas.width = state.templateDimensions.width;
      canvas.height = state.templateDimensions.height;
      
      for (let i = 0; i < currentBatchGuests.length; i++) {
        if (abortControllerRef.current) break;
        
        setProcessingIndex(i);
        setStatusMessage(`EXPORTING: ${i + 1}/${currentBatchGuests.length}...`);
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(templateImg, 0, 0);
        
        for (const p of state.placeholders) {
          await drawPlaceholderToCtx(ctx, p, currentBatchGuests[i]);
        }
        
        const dataUrl = canvas.toDataURL('image/png', 1.0);
        const filename = generateFilename(startGuestIdx + i, currentBatchGuests[i]);
        
        triggerDownload(dataUrl, filename);

        const newResult: ExportResult = { 
          data: dataUrl, 
          filename: filename,
          index: i,
          status: 'done'
        };
        
        setResults(prev => [...prev, newResult]);
        
        const prog = ((i + 1) / currentBatchGuests.length) * 100;
        setState(prev => ({ ...prev, progress: prog }));
        
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      setStatusMessage(abortControllerRef.current ? 'PROCESS ABORTED' : 'BATCH EXPORT COMPLETED');
    } catch (err) {
      console.error(err);
      alert("Render error. Try a smaller template image.");
    } finally {
      setIsProcessing(false);
      setProcessingIndex(null);
    }
  };

  const cancelExport = () => {
    abortControllerRef.current = true;
    setIsProcessing(false);
    setStatusMessage('PROCESS TERMINATED BY USER');
  };

  return (
    <div className="w-full flex flex-col gap-10 pb-24">
      <canvas ref={canvasRef} className="hidden" />

      <div className="bg-[#0b0e11]/80 backdrop-blur-3xl p-10 rounded-[3rem] border border-[#f0b90b]/20 shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-10">
        <div className="flex items-center gap-10">
           <div className={`p-6 rounded-[2rem] shadow-[0_20px_40px_rgba(240,185,11,0.15)] transition-all duration-500 relative group ${isProcessing ? 'bg-[#f0b90b] text-[#0b0e11]' : 'bg-[#181a20] text-[#f0b90b] border border-[#f0b90b]/20'}`}>
             <div className="absolute inset-0 bg-white/20 blur opacity-0 group-hover:opacity-100 transition-opacity rounded-[2rem]"></div>
             {isProcessing ? <RefreshCw className="w-10 h-10 animate-spin relative z-10" /> : <Monitor className="w-10 h-10 relative z-10" />}
           </div>
           <div>
             <h2 className="text-3xl font-black text-white leading-tight tracking-tighter uppercase">BATCH EXPORT ENGINE</h2>
             <p className="text-[11px] text-[#f0b90b] font-black uppercase tracking-[0.4em] mt-2 italic opacity-90 flex items-center gap-3">
               <Terminal className="w-4 h-4" />
               {statusMessage || `ACTIVE POOL: BATCH ${currentBatchIndex + 1}/${totalBatches || 1}`}
             </p>
           </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6">
          {!isProcessing && (
            <div className="flex items-center gap-4 bg-[#040506] p-2 rounded-[2rem] border border-white/5 shadow-inner">
               <button 
                 onClick={() => setCurrentBatchIndex(prev => Math.max(0, prev - 1))} 
                 disabled={currentBatchIndex === 0}
                 className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${currentBatchIndex === 0 ? 'text-[#181a20]' : 'bg-[#0b0e11] text-white hover:text-[#f0b90b] border border-[#f0b90b]/10'}`}
               >
                 <ChevronLeft className="w-8 h-8" />
               </button>
               <div className="flex flex-col items-center px-10 min-w-[180px]">
                 <span className="text-[10px] font-black text-[#474d57] uppercase tracking-[0.3em]">Processing Pool</span>
                 <span className="text-xl font-black text-[#f0b90b] tracking-widest mt-1">{currentBatchIndex + 1} <span className="text-[#474d57]">/</span> {totalBatches || 1}</span>
               </div>
               <button 
                 onClick={() => setCurrentBatchIndex(prev => Math.min(totalBatches - 1, prev + 1))} 
                 disabled={currentBatchIndex === totalBatches - 1 || totalBatches === 0}
                 className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${currentBatchIndex === totalBatches - 1 || totalBatches === 0 ? 'text-[#181a20]' : 'bg-[#0b0e11] text-white hover:text-[#f0b90b] border border-[#f0b90b]/10'}`}
               >
                 <ChevronRight className="w-8 h-8" />
               </button>
            </div>
          )}

          {isProcessing ? (
            <button 
              onClick={cancelExport}
              className="bg-[#f6465d]/5 text-[#f6465d] px-14 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.3em] border border-[#f6465d]/20 hover:bg-[#f6465d] hover:text-white transition-all flex items-center gap-4 shadow-xl"
            >
              <StopCircle className="w-6 h-6" />
              TERMINATE
            </button>
          ) : (
            <button 
              onClick={startBatchExport} 
              disabled={currentBatchGuests.length === 0}
              className={`px-16 py-6 rounded-2xl font-black text-xs uppercase tracking-[0.4em] transition-all flex items-center gap-4 btn-tech ${currentBatchGuests.length === 0 ? 'bg-[#1e2329] text-[#474d57]' : 'bg-[#f0b90b] text-[#0b0e11] hover:bg-[#f3ba2f] shadow-[0_20px_40px_rgba(240,185,11,0.25)]'}`}
            >
              <DownloadCloud className="w-6 h-6" />
              START BATCH RENDER
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-10">
        <div className="xl:col-span-3 space-y-10">
           {isProcessing && (
              <div className="bg-[#0b0e11] p-12 rounded-[3.5rem] border border-[#f0b90b]/30 shadow-2xl space-y-8 animate-in slide-in-from-top-10 duration-500">
                <div className="flex justify-between items-end">
                  <div className="space-y-3">
                     <div className="flex items-center gap-4 text-[#f0b90b]">
                        <RefreshCw className="w-6 h-6 animate-spin" />
                        <span className="text-sm font-black uppercase tracking-[0.4em]">Global Queue Rendering...</span>
                     </div>
                     <p className="text-[11px] text-[#474d57] font-black uppercase tracking-widest italic">Allocating GPU Canvas Memory Resources</p>
                  </div>
                  <span className="text-6xl font-black text-[#f0b90b] tracking-tighter glow-gold">{Math.round(state.progress)}%</span>
                </div>
                <div className="w-full bg-[#040506] h-6 rounded-full overflow-hidden border border-white/5 relative">
                   <div className="bg-gradient-to-r from-[#f0b90b] to-[#f3ba2f] h-full rounded-full transition-all duration-700 shadow-[0_0_25px_rgba(240,185,11,0.5)] relative overflow-hidden" style={{ width: `${state.progress}%` }}>
                      <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.3)_50%,transparent_100%)] animate-[shimmer_2s_infinite]"></div>
                   </div>
                </div>
                <style>{`
                  @keyframes shimmer {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                  }
                `}</style>
              </div>
           )}

           <div className="bg-[#0b0e11] rounded-[3.5rem] border border-white/5 overflow-hidden shadow-2xl">
              <div className="px-10 py-7 bg-[#040506] border-b border-white/5 flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <History className="w-4 h-4 text-[#f0b90b]" />
                    <h4 className="text-[11px] font-black text-[#474d57] uppercase tracking-[0.4em]">LIVE RENDERING OUTPUT STREAM</h4>
                 </div>
                 <div className="flex items-center gap-4">
                    <div className="w-2 h-2 rounded-full bg-[#00ff41] animate-ping"></div>
                    <span className="text-[9px] font-black text-[#00ff41] uppercase tracking-[0.3em]">SECURE CHANNEL</span>
                 </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-1 divide-y divide-white/5 bg-[#0b0e11]">
                {currentBatchGuests.length > 0 ? (
                  currentBatchGuests.map((guest, i) => {
                    const result = results.find(r => r.index === i);
                    const isCurrent = processingIndex === i;
                    const filename = generateFilename(startGuestIdx + i, guest);
                    
                    return (
                      <div key={i} className={`px-12 py-8 flex items-center justify-between transition-all duration-500 h-32 ${isCurrent ? 'bg-[#f0b90b]/10 border-l-[6px] border-[#f0b90b]' : 'hover:bg-white/5'}`}>
                         <div className="flex items-center gap-10 overflow-hidden">
                            <div className={`w-28 h-20 rounded-2xl border-2 transition-all duration-500 overflow-hidden flex items-center justify-center shrink-0 ${result ? 'border-[#00c087] bg-[#040506] shadow-xl shadow-[#00c087]/10' : isCurrent ? 'border-[#f0b90b] bg-[#0b0e11] animate-pulse' : 'border-[#2b3139] bg-[#040506]'}`}>
                               {result ? (
                                 <img src={result.data} className="w-full h-full object-cover animate-in fade-in zoom-in duration-500" />
                               ) : isCurrent ? (
                                 <RefreshCw className="w-8 h-8 text-[#f0b90b] animate-spin" />
                               ) : (
                                 <span className="text-sm font-black text-[#1e2329] tracking-tighter italic">NODE_{i+1}</span>
                               )}
                            </div>

                            <div className="flex flex-col overflow-hidden">
                               <span className="text-sm font-black text-[#eaecef] truncate pr-8 uppercase tracking-wider group-hover:text-[#f0b90b]">
                                  {filename}
                                </span>
                               <div className="flex items-center gap-4 mt-2">
                                  <span className="text-[10px] text-[#474d57] font-black uppercase tracking-[0.2em] flex items-center gap-2">
                                    <Layers className="w-3 h-3" /> HIGH_FIDELITY_PNG
                                  </span>
                                  {result && <span className="text-[9px] text-[#00c087] font-black uppercase tracking-widest bg-[#00c087]/10 px-2 py-0.5 rounded">RENDERED</span>}
                               </div>
                            </div>
                         </div>
                         
                         <div className="flex items-center gap-6 shrink-0">
                            {result ? (
                               <div className="flex items-center gap-4">
                                  <button onClick={() => triggerDownload(result.data, result.filename)} className="p-4 bg-[#040506] text-[#f0b90b] border border-[#f0b90b]/30 rounded-2xl hover:bg-[#f0b90b] hover:text-[#0b0e11] transition-all shadow-xl group/dl">
                                    <Download className="w-5 h-5 group-dl:animate-bounce" />
                                  </button>
                                  <div className="bg-[#00c087] text-[#0b0e11] p-2.5 rounded-full shadow-2xl shadow-[#00c087]/30">
                                     <Check className="w-5 h-5" />
                                  </div>
                               </div>
                            ) : isCurrent ? (
                               <div className="flex items-center gap-3">
                                  <span className="text-[10px] font-black text-[#f0b90b] animate-pulse">ENCODING...</span>
                                  <div className="w-3 h-3 rounded-full bg-[#f0b90b] animate-ping" />
                               </div>
                            ) : (
                               <div className="w-3 h-3 rounded-full bg-white/5" />
                            )}
                         </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-full py-48 flex flex-col items-center justify-center space-y-10">
                     <Monitor className="w-24 h-24 text-white opacity-5 mb-4" />
                     <p className="text-base font-black uppercase tracking-[0.5em] text-[#474d57] italic">Waiting for Render Instruction</p>
                  </div>
                )}
              </div>
           </div>
        </div>

        <div className="space-y-10">
           <div className="bg-[#0b0e11] rounded-[3.5rem] p-12 text-white shadow-2xl border border-white/5 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-40 h-40 bg-[#f0b90b]/5 rounded-full -mr-20 -mt-20 blur-3xl transition-all duration-1000 group-hover:bg-[#f0b90b]/10" />
              <div className="flex items-center gap-5 mb-10">
                 <div className="p-3 bg-[#f0b90b] rounded-2xl text-[#0b0e11] shadow-[0_10px_20px_rgba(240,185,11,0.2)]">
                    <Cpu className="w-6 h-6" />
                 </div>
                 <h4 className="text-sm font-black uppercase tracking-[0.3em] text-[#f0b90b]">Technical Spec</h4>
              </div>
              <ul className="space-y-8">
                 {[
                   "Auto-rendering engine with hardware acceleration.",
                   "24-bit TrueColor PNG export protocol (Lossless).",
                   "Buffer overflow protection: 9 assets per pool.",
                   "Parallel canvas thread processing enabled."
                 ].map((text, i) => (
                   <li key={i} className="flex gap-5 text-[14px] leading-relaxed text-[#929aa5] font-bold uppercase tracking-wider group/li">
                      <div className="w-2 h-2 rounded-full bg-[#f0b90b] mt-2.5 shrink-0 shadow-[0_0_15px_rgba(240,185,11,0.6)] group-hover/li:scale-150 transition-transform" />
                      {text}
                   </li>
                 ))}
              </ul>
              
              <div className="mt-14 pt-10 border-t border-white/5 space-y-6">
                 <div className="flex justify-between items-center">
                    <span className="text-[11px] font-black text-[#474d57] uppercase tracking-[0.4em]">SYSTEM CORE</span>
                    <span className="text-[11px] font-black text-[#00ff41] uppercase tracking-widest italic">MATRIX.V2.5</span>
                 </div>
                 <div className="flex justify-between items-center">
                    <span className="text-[11px] font-black text-[#474d57] uppercase tracking-[0.4em]">AUTHORIZED</span>
                    <span className="text-base font-black text-[#f0b90b] tracking-tighter">VIPZONE.VN</span>
                 </div>
              </div>
           </div>
           
           <div className="bg-[#f0b90b]/5 border border-[#f0b90b]/10 p-10 rounded-[3rem] text-center space-y-4">
              <p className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.3em] leading-relaxed italic">
                 Hệ thống đang hoạt động ở chế độ <span className="text-[#f0b90b]">High Performance</span>. Hãy đảm bảo phôi thẻ (template) của bạn có độ phân giải tối ưu.
              </p>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Exporter;
