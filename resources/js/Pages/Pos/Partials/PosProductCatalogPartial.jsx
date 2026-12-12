import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { BoltIcon, SearchIcon, ScanIcon, DocumentIcon } from '@/Components/Shared/Icons';
import PosSymptomEmptyModal from './PosSymptomEmptyModal';
import PosProductCardPartial from './PosProductCardPartial';

export default function PosProductCatalogPartial({
    searchQuery, setSearchQuery, filteredMedicines,
    onSelectMedicine, onOpenPrescriptionQueue, onOpenAiPrescriptionCheck,
}) {
    const [isAiMode, setIsAiMode] = useState(false);
    const [symptoms, setSymptoms] = useState('');
    const [isSearchingAi, setIsSearchingAi] = useState(false);
    const [aiResults, setAiResults] = useState(null);
    const [emptySymptomModal, setEmptySymptomModal] = useState(null);
    const inputRef = useRef(null);

    useEffect(() => {
        inputRef.current?.focus();
    }, [isAiMode]);

    const handleSymptomKeyDown = async (e) => {
        if (e.key !== 'Enter' || !symptoms.trim()) return;
        setIsSearchingAi(true);
        setAiResults(null);
        try {
            const res = await axios.post(route('api.pos.smart-search'), { symptoms: symptoms.trim() });
            const matched = res.data?.medicines || [];
            const sellable = matched.filter((m) => (m.stock || 0) > 0);
            if (sellable.length === 0) {
                setEmptySymptomModal({
                    isError: false,
                    keywords: res.data?.keywords || res.data?.ai_analysis || [],
                    alternatives: res.data?.alternative_recommendations || [],
                    message: `Tidak ada stok obat layak jual (FEFO > ${res.data?.min_sellable_days || 30} hari) untuk keluhan "${symptoms.trim()}" di katalog saat ini.`,
                });
            } else {
                setAiResults(matched);
            }
        } catch (err) {
            setEmptySymptomModal({
                isError: true,
                keywords: [],
                alternatives: [],
                message: err.response?.data?.message || 'Gagal menganalisis keluhan pasien. Silakan gunakan pencarian nama obat.',
            });
        } finally {
            setIsSearchingAi(false);
        }
    };

    const displayMedicines = isAiMode && aiResults !== null ? aiResults : filteredMedicines;

    return (
        <div className="flex-1 flex flex-col bg-white dark:bg-[#1E272E] rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800 overflow-hidden relative">
            <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => { setIsAiMode(!isAiMode); setAiResults(null); }}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                        isAiMode
                            ? 'bg-[#48CFA4] text-white shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#48CFA4]/50'
                            : 'bg-slate-50 dark:bg-[#151E24] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-[#48CFA4]'
                    }`}
                >
                    <BoltIcon className="w-4 h-4" />
                    {isAiMode ? 'Cari Gejala' : 'Cari Obat'}
                </button>

                <div className="relative flex-1 min-w-[180px]">
                    {!isAiMode ? (
                        <input
                            ref={inputRef} autoFocus type="text"
                            placeholder="Ketik nama obat, SKU, atau scan barcode..."
                            className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 focus:ring-2 focus:ring-[#48CFA4] focus:border-[#48CFA4]"
                            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    ) : (
                        <input
                            ref={inputRef} autoFocus type="text" disabled={isSearchingAi}
                            placeholder="Ketik keluhan pasien lalu tekan Enter..."
                            className="w-full pl-9 pr-3 py-2.5 text-xs bg-[#EAF5F0] dark:bg-[#253939] border border-[#48CFA4]/40 rounded-xl text-[#246A55] dark:text-[#67E2B4] placeholder-[#246A55]/70 dark:placeholder-[#67E2B4]/70 focus:ring-2 focus:ring-[#48CFA4]"
                            value={symptoms} onChange={(e) => setSymptoms(e.target.value)} onKeyDown={handleSymptomKeyDown}
                        />
                    )}
                    <SearchIcon className={`w-4 h-4 absolute left-3 top-3 ${isAiMode ? 'text-[#246A55] dark:text-[#67E2B4]' : 'text-slate-500 dark:text-slate-400'}`} />
                </div>

                <button type="button" onClick={onOpenAiPrescriptionCheck} className="px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 bg-[#48CFA4] hover:bg-[#3AB890] text-white shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#30413B] whitespace-nowrap cursor-pointer">
                    <ScanIcon className="w-4 h-4" /> Scan Resep
                </button>

                <button type="button" onClick={onOpenPrescriptionQueue} className="px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 bg-white dark:bg-[#151E24] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-[#48CFA4] whitespace-nowrap cursor-pointer">
                    <DocumentIcon className="w-4 h-4" /> Tarik Resep
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar relative">
                {isSearchingAi && (
                    <div className="absolute inset-0 bg-white/85 dark:bg-[#1E272E]/85 backdrop-blur-sm z-10 flex flex-col items-center justify-center">
                        <div className="w-9 h-9 border-4 border-[#EAF5F0] border-t-[#48CFA4] rounded-full animate-spin mb-2.5" />
                        <p className="text-slate-800 dark:text-slate-100 font-bold text-xs">Mencocokkan keluhan dengan stok layak jual...</p>
                    </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {displayMedicines.map((med) => (
                        <PosProductCardPartial key={med.id} med={med} onSelect={onSelectMedicine} />
                    ))}
                </div>
            </div>

            <PosSymptomEmptyModal info={emptySymptomModal} onClose={() => { setEmptySymptomModal(null); inputRef.current?.focus(); }} />
        </div>
    );
}
