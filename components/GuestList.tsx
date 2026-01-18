
import React, { useState, useMemo } from 'react';
import { 
  Trash2, 
  Plus, 
  Users,
  Image as ImageIcon,
  Upload,
  UserPlus,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertCircle,
  Table as TableIcon,
  Zap,
  ChevronRight,
  Database,
  ArrowRightLeft,
  Columns,
  Info,
  Type,
  Camera,
  Activity,
  Terminal,
  // Added RefreshCw import to fix the compilation error
  RefreshCw
} from 'lucide-react';
import { GuestData, Placeholder } from '../types.ts';

interface GuestListProps {
  guests: GuestData[];
  setGuests: (guests: GuestData[]) => void;
  placeholders: Placeholder[];
}

const MAX_GUESTS = 2000;

const GuestList: React.FC<GuestListProps> = ({ guests, setGuests, placeholders }) => {
  const [newGuestValues, setNewGuestValues] = useState<Record<string, string>>({});
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkStep, setBulkStep] = useState<1 | 2>(1);
  const [bulkText, setBulkText] = useState('');
  const [importLoading, setImportLoading] = useState(false);

  const textPlaceholders = useMemo(() => placeholders.filter(p => p.type === 'text'), [placeholders]);
  const imagePlaceholders = useMemo(() => placeholders.filter(p => p.type === 'image'), [placeholders]);
  const allPlaceholders = useMemo(() => [...textPlaceholders, ...imagePlaceholders], [textPlaceholders, imagePlaceholders]);

  const handleAddGuest = () => {
    if (guests.length >= MAX_GUESTS) return;
    const values = Object.values(newGuestValues) as string[];
    const hasData = values.some(v => v && v.trim() !== '');
    if (!hasData) return;

    const guest: GuestData = {
      id: `guest-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      ...newGuestValues
    };
    allPlaceholders.forEach(p => { if (!guest[p.name]) guest[p.name] = ''; });
    setGuests([guest, ...guests]);
    setNewGuestValues({});
  };

  const handleGuestImageUpload = (guestId: string, pName: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setGuests(guests.map(g => g.id === guestId ? { ...g, [pName]: event.target?.result as string } : g));
      };
      reader.readAsDataURL(file);
    }
  };

  const parsedData = useMemo(() => {
    if (!bulkText.trim()) return [];
    const lines = bulkText.trim().split(/\r?\n/);
    const delimiter = lines[0].includes('\t') ? '\t' : ',';
    return lines.map(line => line.split(delimiter).map(v => v.trim()));
  }, [bulkText]);

  const handleBulkImport = () => {
    setImportLoading(true);
    setTimeout(() => {
      if (parsedData.length === 0) {
        setImportLoading(false);
        return;
      }

      const newGuests: GuestData[] = parsedData.map((row, rowIdx) => {
        const guest: GuestData = { id: `guest-bulk-${Date.now()}-${rowIdx}` };
        textPlaceholders.forEach((p, vIdx) => {
          guest[p.name] = row[vIdx] || '';
        });
        imagePlaceholders.forEach(p => {
          guest[p.name] = '';
        });
        return guest;
      });

      setGuests([...newGuests, ...guests].slice(0, MAX_GUESTS));
      setImportLoading(false);
      setShowBulkModal(false);
      setBulkText('');
      setBulkStep(1);
    }, 800);
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#0b0e11] relative">
      <div className="bg-[#181a20] border-b border-[#f0b90b]/10 px-10 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shrink-0 shadow-2xl">
        <div className="flex items-center gap-7">
           <div className="relative">
              <div className="absolute inset-0 bg-[#f0b90b] blur-xl opacity-20"></div>
              <div className="w-16 h-16 bg-[#0b0e11] border border-[#f0b90b]/40 rounded-2xl flex items-center justify-center shadow-2xl relative z-10">
                 <Database className="text-[#f0b90b] w-8 h-8" />
              </div>
           </div>
           <div>
              <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                CENTRAL DATABASE
                <span className="bg-[#f0b90b]/10 text-[#f0b90b] text-[10px] font-black px-3 py-1 rounded-lg border border-[#f0b90b]/30 uppercase tracking-widest">STABLE RELEASE</span>
              </h2>
              <div className="flex items-center gap-6 mt-2">
                 <span className="text-[10px] font-black text-[#929aa5] flex items-center gap-2 uppercase tracking-[0.2em]">
                   <Users className="w-4 h-4 text-[#f0b90b]" /> {guests.length} Assets Mounted
                 </span>
                 <div className="w-px h-3 bg-white/10"></div>
                 <span className="text-[10px] font-black text-[#f0b90b] flex items-center gap-2 uppercase tracking-[0.2em]">
                   <Activity className="w-4 h-4 animate-pulse" /> Data Stream Ready
                 </span>
              </div>
           </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => { setShowBulkModal(true); setBulkStep(1); }}
            className="flex items-center gap-3 px-8 py-4 bg-[#f0b90b] text-black rounded-xl text-xs font-black uppercase tracking-[0.2em] hover:bg-[#f0b90b] transition-all shadow-[0_15px_30px_rgba(240,185,11,0.2)] hover:-translate-y-1 active:translate-y-0 btn-tech"
          >
            <FileSpreadsheet className="w-5 h-5" />
            Bulk Import (Excel/CSV)
          </button>
          <button 
            onClick={() => { if(confirm('Làm trống toàn bộ dữ liệu hiện tại?')) setGuests([]); }}
            className="p-4 text-[#474d57] hover:text-[#f6465d] hover:bg-[#f6465d]/10 rounded-xl transition-all border border-[#2b3139] hover:border-[#f6465d]/40 group"
          >
            <Trash2 className="w-5 h-5 group-hover:scale-110" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {/* Real-time Entry Panel */}
        <div className="bg-[#181a20]/60 border-b border-white/5 px-10 py-6 sticky top-0 z-20">
           <div className="flex items-center gap-3 mb-5 px-1">
              <Zap className="w-4 h-4 text-[#f0b90b]" />
              <span className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.3em]">Direct Data Entry Terminal</span>
           </div>
           <div className="flex items-end gap-6">
              <div className="flex flex-col gap-2 shrink-0">
                 <span className="text-[9px] font-black text-[#474d57] uppercase tracking-widest">Entry ID</span>
                 <div className="h-14 w-16 flex items-center justify-center bg-[#0b0e11] border border-[#f0b90b]/20 rounded-xl text-xs font-black text-[#f0b90b] shadow-inner">
                    {guests.length + 1}
                 </div>
              </div>
              
              <div className="flex-1 grid gap-5 overflow-x-auto pb-1" style={{ gridTemplateColumns: `repeat(${allPlaceholders.length}, minmax(200px, 1fr))` }}>
                 {allPlaceholders.map((p) => (
                   <div key={p.id} className="flex flex-col gap-2">
                      <div className="flex items-center justify-between px-1">
                         <span className="text-[10px] font-black text-[#929aa5] uppercase tracking-widest truncate">{p.name}</span>
                         <span className={`text-[8px] font-black px-2 py-0.5 rounded border ${p.type === 'text' ? 'bg-[#f0b90b]/5 border-[#f0b90b]/20 text-[#f0b90b]' : 'bg-white/5 border-white/10 text-[#eaecef]'}`}>
                           {p.text === 'text' ? 'TEXT' : 'IMAGE'}
                         </span>
                      </div>
                      {p.type === 'text' ? (
                        <input 
                          type="text"
                          placeholder={`Enter ${p.name}...`}
                          value={newGuestValues[p.name] || ''}
                          onChange={(e) => setNewGuestValues(prev => ({...prev, [p.name]: e.target.value}))}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddGuest()}
                          className="h-14 bg-[#0b0e11] border border-[#2b3139] rounded-xl px-5 text-sm font-bold text-white outline-none focus:border-[#f0b90b] focus:shadow-[0_0_15px_rgba(240,185,11,0.1)] transition-all"
                        />
                      ) : (
                        <div className="relative h-14 bg-[#0b0e11] border border-[#2b3139] rounded-xl flex items-center justify-center group overflow-hidden hover:border-[#f0b90b] transition-all">
                           {newGuestValues[p.name] ? (
                             <img src={newGuestValues[p.name]} className="w-full h-full object-cover" alt="Preview" />
                           ) : (
                             <div className="flex items-center gap-3 text-[#474d57] group-hover:text-[#f0b90b]">
                                <Camera className="w-5 h-5" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Sync Resource</span>
                             </div>
                           )}
                           <input 
                            type="file" 
                            accept="image/*" 
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = (ev) => setNewGuestValues(prev => ({ ...prev, [p.name]: ev.target?.result as string }));
                                reader.readAsDataURL(file);
                              }
                            }} 
                            className="absolute inset-0 opacity-0 cursor-pointer" 
                           />
                        </div>
                      )}
                   </div>
                 ))}
              </div>

              <button 
                onClick={handleAddGuest}
                className="h-14 w-44 bg-[#0b0e11] text-[#f0b90b] border border-[#f0b90b]/40 rounded-xl font-black text-[10px] uppercase tracking-[0.3em] hover:bg-[#f0b90b] hover:text-black transition-all shadow-xl active:scale-95 flex items-center justify-center gap-3 shrink-0 group"
              >
                <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" /> COMMIT DATA
              </button>
           </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#0b0e11] scrollbar-hide">
           <table className="w-full text-left border-collapse min-w-[1200px]">
              <thead className="sticky top-0 z-10">
                 <tr className="bg-[#181a20] border-b border-[#f0b90b]/10">
                    <th className="px-10 py-6 text-[10px] font-black text-[#474d57] uppercase tracking-[0.3em] w-[140px]">METADATA ID</th>
                    {allPlaceholders.map(p => (
                      <th key={p.id} className="px-10 py-6">
                        <div className="flex items-center gap-3">
                           <div className={`w-2.5 h-2.5 rounded-full bg-[#f0b90b]`} />
                           <span className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.25em]">{p.name}</span>
                        </div>
                      </th>
                    ))}
                    <th className="px-10 py-6 text-right w-[140px] text-[10px] font-black text-[#474d57] uppercase tracking-[0.3em]">OPERATIONS</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-white/5 bg-[#0b0e11]">
                 {guests.length === 0 ? (
                   <tr>
                      <td colSpan={allPlaceholders.length + 2} className="py-56 text-center">
                         <div className="flex flex-col items-center justify-center opacity-20 space-y-8">
                            <Database className="w-28 h-28 text-white mb-4 animate-pulse" />
                            <h3 className="text-3xl font-black text-white uppercase tracking-[0.5em] italic">Null Data Stream</h3>
                         </div>
                      </td>
                   </tr>
                 ) : (
                   guests.map((guest, idx) => (
                     <tr key={guest.id} className="hover:bg-white/5 transition-all group/row">
                        <td className="px-10 py-7">
                           <span className="text-xs font-black text-[#474d57] group-hover/row:text-[#f0b90b] transition-colors font-mono">
                             NODE::{String(guests.length - idx).padStart(4, '0')}
                           </span>
                        </td>
                        {allPlaceholders.map(p => (
                          <td key={p.id} className="px-10 py-7">
                            {p.type === 'text' ? (
                              <input 
                                type="text"
                                value={guest[p.name] || ''}
                                onChange={(e) => {
                                  const updated = [...guests];
                                  updated[idx] = { ...updated[idx], [p.name]: e.target.value };
                                  setGuests(updated);
                                }}
                                className="bg-transparent text-sm font-bold text-[#eaecef] w-full focus:bg-[#181a20] px-4 py-3 rounded-xl border border-transparent focus:border-[#f0b90b]/30 transition-all outline-none"
                              />
                            ) : (
                              <div className={`relative w-24 h-24 rounded-2xl border-2 overflow-hidden shadow-2xl group/img transition-all flex items-center justify-center ${guest[p.name] ? 'border-[#2b3139] bg-[#181a20]' : 'border-dashed border-[#474d57] bg-black'}`}>
                                 {guest[p.name] ? (
                                   <img src={guest[p.name]} className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-500" alt="Guest" />
                                 ) : (
                                   <div className="flex flex-col items-center gap-2">
                                      <Upload className="w-6 h-6 text-[#474d57]" />
                                      <span className="text-[9px] font-black text-[#474d57] uppercase tracking-widest">NO ASSET</span>
                                   </div>
                                 )}
                                 <div className="absolute inset-0 bg-[#0b0e11]/80 opacity-0 group-hover/img:opacity-100 flex flex-col items-center justify-center transition-all cursor-pointer">
                                    <Camera className="w-6 h-6 text-[#f0b90b] mb-2" />
                                    <span className="text-[10px] font-black text-[#f0b90b] uppercase tracking-widest">Update</span>
                                    <input type="file" accept="image/*" onChange={(e) => handleGuestImageUpload(guest.id, p.name, e)} className="absolute inset-0 opacity-0 cursor-pointer" />
                                 </div>
                              </div>
                            )}
                          </td>
                        ))}
                        <td className="px-10 py-7 text-right">
                           <button 
                            onClick={() => setGuests(guests.filter(g => g.id !== guest.id))}
                            className="p-4 text-[#474d57] hover:text-[#f6465d] hover:bg-[#f6465d]/10 rounded-xl transition-all active:scale-90 group/del"
                           >
                             <Trash2 className="w-6 h-6 group-hover/del:scale-110" />
                           </button>
                        </td>
                     </tr>
                   ))
                 )}
              </tbody>
           </table>
        </div>
      </div>

      {/* Bulk Import Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <div className="bg-[#181a20] border border-[#f0b90b]/20 w-full max-w-4xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-10 py-8 border-b border-white/5 flex items-center justify-between shrink-0">
               <div className="flex items-center gap-5">
                  <div className="p-3 bg-[#f0b90b] rounded-2xl text-black">
                     <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white tracking-widest uppercase">Import Mass Assets</h3>
                    <p className="text-[10px] font-black text-[#474d57] uppercase tracking-[0.3em] mt-1">Excel / CSV / Google Sheets Data Pipeline</p>
                  </div>
               </div>
               <button onClick={() => setShowBulkModal(false)} className="p-3 text-[#474d57] hover:text-white transition-colors">
                  <X className="w-6 h-6" />
               </button>
            </div>

            <div className="flex-1 overflow-auto p-10">
               {bulkStep === 1 ? (
                 <div className="space-y-8 animate-in slide-in-from-bottom-5">
                    <div className="bg-[#0b0e11] border border-[#f0b90b]/10 p-6 rounded-2xl flex items-start gap-5">
                       <Info className="w-6 h-6 text-[#f0b90b] shrink-0 mt-1" />
                       <p className="text-xs text-[#929aa5] leading-relaxed font-bold uppercase tracking-wider">
                          Dán dữ liệu của bạn vào ô dưới đây. Hệ thống hỗ trợ định dạng ngăn cách bằng phím <span className="text-[#f0b90b]">TAB</span> (khi copy từ Excel) hoặc dấu <span className="text-[#f0b90b]">PHẨY</span>.
                          Thứ tự các cột tương ứng với: {textPlaceholders.map(p => p.name).join(', ')}.
                       </p>
                    </div>
                    <textarea 
                      placeholder="Nguyễn Văn A, Giám đốc, Hà Nội..."
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      className="w-full h-80 bg-[#0b0e11] border border-[#2b3139] rounded-3xl p-8 text-sm font-bold text-white outline-none focus:border-[#f0b90b] transition-all resize-none font-mono"
                    />
                    <div className="flex justify-end pt-4">
                       <button 
                         onClick={() => setBulkStep(2)}
                         disabled={!bulkText.trim()}
                         className="px-12 py-5 bg-[#f0b90b] text-black font-black text-xs uppercase tracking-[0.3em] rounded-2xl shadow-xl hover:-translate-y-1 transition-all flex items-center gap-4 disabled:opacity-20"
                       >
                         Next Step <ChevronRight className="w-5 h-5" />
                       </button>
                    </div>
                 </div>
               ) : (
                 <div className="space-y-8 animate-in slide-in-from-right-5">
                    <div className="flex items-center justify-between mb-2">
                       <span className="text-[10px] font-black text-[#929aa5] uppercase tracking-[0.3em]">Parsed Data Preview ({parsedData.length} records)</span>
                       <button onClick={() => setBulkStep(1)} className="text-[10px] font-black text-[#f0b90b] uppercase tracking-[0.3em] hover:underline underline-offset-4">Go Back</button>
                    </div>
                    <div className="overflow-hidden rounded-2xl border border-white/5 max-h-[400px] overflow-y-auto bg-[#0b0e11]">
                       <table className="w-full text-left border-collapse">
                          <thead className="sticky top-0 z-10">
                             <tr className="bg-[#1e2329] border-b border-white/5">
                                <th className="px-6 py-4 text-[9px] font-black text-[#474d57] uppercase tracking-widest">Row</th>
                                {textPlaceholders.map(p => (
                                  <th key={p.id} className="px-6 py-4 text-[9px] font-black text-[#f0b90b] uppercase tracking-widest">{p.name}</th>
                                ))}
                             </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                             {parsedData.map((row, i) => (
                               <tr key={i} className="hover:bg-white/5">
                                  <td className="px-6 py-4 text-[10px] font-bold text-[#474d57]">{i+1}</td>
                                  {textPlaceholders.map((p, vIdx) => (
                                    <td key={p.id} className="px-6 py-4 text-[10px] font-bold text-[#eaecef]">{row[vIdx] || '-'}</td>
                                  ))}
                               </tr>
                             ))}
                          </tbody>
                       </table>
                    </div>
                    <div className="flex justify-end pt-6">
                       <button 
                         onClick={handleBulkImport}
                         disabled={importLoading}
                         className="px-16 py-6 bg-[#f0b90b] text-black font-black text-xs uppercase tracking-[0.4em] rounded-2xl shadow-[0_15px_30px_rgba(240,185,11,0.25)] hover:scale-105 transition-all flex items-center gap-4 disabled:opacity-50 btn-tech"
                       >
                         {importLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Terminal className="w-5 h-5" />}
                         {importLoading ? 'ENCODING DATA...' : 'COMMIT ALL ASSETS'}
                       </button>
                    </div>
                 </div>
               )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuestList;
