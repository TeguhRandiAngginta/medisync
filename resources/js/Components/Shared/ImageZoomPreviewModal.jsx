import React, { useState, useEffect } from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { CloseIcon } from '@/Components/Shared/Icons';

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const STEP_ZOOM = 0.25;

export default function ImageZoomPreviewModal({ isOpen, onClose, imageUrl, title = 'Preview Foto Resep' }) {
    const [zoom, setZoom] = useState(1);

    useEffect(() => {
        if (isOpen) setZoom(1);
    }, [isOpen, imageUrl]);

    if (!isOpen || !imageUrl) return null;

    const zoomOut = () => setZoom((z) => Math.max(MIN_ZOOM, Number((z - STEP_ZOOM).toFixed(2))));
    const zoomIn = () => setZoom((z) => Math.min(MAX_ZOOM, Number((z + STEP_ZOOM).toFixed(2))));
    const resetZoom = () => setZoom(1);

    return (
        <ModalPortal onClose={onClose} zClass="z-[70]" padding="p-3 sm:p-5">
            <div className="my-auto bg-white dark:bg-[#1E272E] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-5xl w-[96vw] max-h-[92vh] flex flex-col overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{title}</h3>

                    <div className="flex items-center gap-1.5">
                        <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151E24] p-0.5">
                            <button
                                type="button"
                                onClick={zoomOut}
                                disabled={zoom <= MIN_ZOOM}
                                aria-label="Perkecil"
                                className="px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg disabled:opacity-40 cursor-pointer"
                            >
                                -
                            </button>
                            <button
                                type="button"
                                onClick={resetZoom}
                                title="Reset Zoom"
                                className="px-2.5 py-1 text-[11px] font-mono tabular-nums font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                            >
                                {Math.round(zoom * 100)}%
                            </button>
                            <button
                                type="button"
                                onClick={zoomIn}
                                disabled={zoom >= MAX_ZOOM}
                                aria-label="Perbesar"
                                className="px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg disabled:opacity-40 cursor-pointer"
                            >
                                +
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup Preview"
                            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                            <CloseIcon className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-auto bg-slate-100/80 dark:bg-[#151D23] p-4 flex items-center justify-center custom-scrollbar">
                    <img
                        src={imageUrl}
                        alt={title}
                        style={{ width: `${Math.round(zoom * 100)}%` }}
                        className="max-w-none rounded-xl shadow-md transition-[width] duration-150 object-contain"
                    />
                </div>

                <div className="px-5 py-3 bg-slate-50 dark:bg-[#151E24] border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Gunakan tombol + / - untuk memperbesar detail tulisan resep.
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-[#1E272E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </ModalPortal>
    );
}
