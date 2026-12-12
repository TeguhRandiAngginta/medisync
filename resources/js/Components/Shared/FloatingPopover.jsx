import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const GAP = 6;
const MARGIN = 8;

/**
 * Popover melayang (portal + posisi fixed) yang tidak terpotong overflow tabel.
 * Menutup saat klik di luar, tombol Escape, atau saat halaman di-resize.
 */
export default function FloatingPopover({ open, anchorRef, onClose, width = 320, children }) {
    const panelRef = useRef(null);
    const [pos, setPos] = useState({ top: 0, left: 0, ready: false });

    const reposition = () => {
        const anchor = anchorRef.current;
        if (!anchor) return;
        const rect = anchor.getBoundingClientRect();
        const panelH = panelRef.current?.offsetHeight || 0;
        const w = Math.min(width, window.innerWidth - MARGIN * 2);
        const left = Math.min(Math.max(MARGIN, rect.right - w), window.innerWidth - w - MARGIN);
        const below = rect.bottom + GAP;
        const top = below + panelH > window.innerHeight - MARGIN && rect.top - GAP - panelH > MARGIN
            ? rect.top - GAP - panelH
            : below;
        setPos({ top, left, ready: true });
    };

    useLayoutEffect(() => {
        if (open) reposition();
        else setPos((p) => ({ ...p, ready: false }));
    }, [open]);

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => {
            if (panelRef.current?.contains(e.target) || anchorRef.current?.contains(e.target)) return;
            onClose();
        };
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        window.addEventListener('resize', onClose);
        window.addEventListener('scroll', reposition, true);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', onClose);
            window.removeEventListener('scroll', reposition, true);
        };
    }, [open]);

    if (!open || typeof document === 'undefined') return null;

    return createPortal(
        <div
            ref={panelRef}
            style={{ top: pos.top, left: pos.left, width: Math.min(width, window.innerWidth - MARGIN * 2), visibility: pos.ready ? 'visible' : 'hidden' }}
            className="fixed z-[70] rounded-2xl border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-[#1E272E] dark:text-slate-100 shadow-2xl"
            role="dialog"
        >
            {children}
        </div>,
        document.body,
    );
}
