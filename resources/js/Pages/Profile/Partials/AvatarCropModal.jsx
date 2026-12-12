import React, { useState, useRef, useEffect } from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { CloseIcon, RestoreIcon, CheckCircleIcon } from '@/Components/Shared/Icons';
import { CROP_VIEWPORT_SIZE, getBaseCoverScale, clampPanOffset, exportCroppedAvatarFile } from './avatarCropHelper';

export default function AvatarCropModal({ isOpen, sourceUrl, sourceMime, onClose, onApply }) {
    const imgRef = useRef(null);
    const dragRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });
    const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [isExporting, setIsExporting] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setZoom(1);
            setOffset({ x: 0, y: 0 });
            setNaturalSize({ width: 0, height: 0 });
        }
    }, [isOpen, sourceUrl]);

    if (!isOpen || !sourceUrl) return null;

    const handleImageLoad = (e) => {
        setNaturalSize({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight });
        setZoom(1);
        setOffset({ x: 0, y: 0 });
    };

    const updateZoom = (nextZoom) => {
        const clampedZoom = Math.min(3, Math.max(1, Number(nextZoom) || 1));
        setZoom(clampedZoom);
        setOffset((prev) => clampPanOffset(prev, naturalSize.width, naturalSize.height, clampedZoom));
    };

    const handleReset = () => { setZoom(1); setOffset({ x: 0, y: 0 }); };

    const handlePointerDown = (e) => {
        if (!naturalSize.width) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, originX: offset.x, originY: offset.y };
    };

    const handlePointerMove = (e) => {
        if (!dragRef.current.active) return;
        const next = { x: dragRef.current.originX + (e.clientX - dragRef.current.startX), y: dragRef.current.originY + (e.clientY - dragRef.current.startY) };
        setOffset(clampPanOffset(next, naturalSize.width, naturalSize.height, zoom));
    };

    const handlePointerEnd = (e) => {
        if (dragRef.current.active) {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
            dragRef.current.active = false;
        }
    };

    const handleApplyCrop = async () => {
        if (!imgRef.current || isExporting) return;
        setIsExporting(true);
        try {
            const croppedFile = await exportCroppedAvatarFile(imgRef.current, { zoom, offset, sourceMime });
            onApply(croppedFile);
        } finally {
            setIsExporting(false);
        }
    };

    const baseScale = getBaseCoverScale(naturalSize.width, naturalSize.height);
    const baseW = naturalSize.width * baseScale;
    const baseH = naturalSize.height * baseScale;

    return (
        <ModalPortal>
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
                <div className="bg-white dark:bg-[#1E272E] rounded-2xl w-[95vw] max-w-md max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-700/80 flex flex-col">
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/80 dark:bg-[#151E24]/80">
                        <div>
                            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Sesuaikan Foto Profil</h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Geser dan perbesar foto di dalam bingkai bulat (1:1)</p>
                        </div>
                        <button type="button" onClick={onClose} title="Tutup" className="w-8 h-8 rounded-xl bg-white dark:bg-[#212E36] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer">
                            <CloseIcon className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="p-5 space-y-4">
                        <div className="flex flex-col items-center">
                            <div
                                onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerEnd} onPointerCancel={handlePointerEnd}
                                style={{ width: CROP_VIEWPORT_SIZE, height: CROP_VIEWPORT_SIZE }}
                                className="relative overflow-hidden rounded-2xl bg-slate-900 border border-slate-300 dark:border-slate-700 touch-none select-none cursor-grab active:cursor-grabbing flex items-center justify-center"
                            >
                                <img
                                    ref={imgRef} src={sourceUrl} alt="Pratinjau Potong" draggable={false} onLoad={handleImageLoad}
                                    style={{ width: baseW ? `${baseW}px` : '100%', height: baseH ? `${baseH}px` : '100%', maxWidth: 'none', transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`, transformOrigin: 'center center' }}
                                    className="pointer-events-none select-none object-cover"
                                />
                                <div className="absolute inset-0 rounded-full ring-2 ring-[#48CFA4] shadow-[0_0_0_999px_rgba(15,23,42,0.58)] pointer-events-none" />
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-2.5 text-center">Hasil potongan disimpan tajam dalam resolusi 512 × 512 px.</p>
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-800 space-y-2">
                            <div className="flex items-center justify-between text-xs font-bold">
                                <label htmlFor="avatar_zoom_range" className="text-slate-700 dark:text-slate-200">Perbesaran (Zoom)</label>
                                <span className="font-mono tabular-nums text-[#246A55] dark:text-[#67E2B4]">{zoom.toFixed(2)}x</span>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">1x</span>
                                <input id="avatar_zoom_range" type="range" min="1" max="3" step="0.05" value={zoom} onChange={(e) => updateZoom(e.target.value)} className="w-full h-2 rounded-lg appearance-none bg-slate-200 dark:bg-slate-700 accent-[#48CFA4] cursor-pointer" />
                                <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">3x</span>
                            </div>
                        </div>
                    </div>

                    <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#151E24]/80 flex flex-wrap items-center justify-between gap-2">
                        <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 dark:bg-[#1E272E] dark:hover:bg-[#253139] dark:text-slate-200 dark:border-slate-700 transition-colors cursor-pointer">
                            <RestoreIcon className="w-3.5 h-3.5" />
                            <span>Reset</span>
                        </button>
                        <div className="flex items-center gap-2 ml-auto">
                            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-[#1E272E] dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors cursor-pointer">Batal</button>
                            <button type="button" onClick={handleApplyCrop} disabled={isExporting || !naturalSize.width} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#48CFA4] hover:bg-[#3AB890] text-white shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] disabled:opacity-50 transition-colors cursor-pointer">
                                <CheckCircleIcon className="w-4 h-4" />
                                <span>{isExporting ? 'Memproses...' : 'Terapkan Foto'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
