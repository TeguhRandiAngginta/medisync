import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * Render overlay langsung ke document.body agar tidak terpotong stacking context
 * (sidebar/main) dan selalu berada di atas layout. Default z-[60].
 */
export default function ModalPortal({ children, onClose, zClass = 'z-[60]', align = 'items-center', padding = 'p-2.5 sm:p-4' }) {
    useEffect(() => {
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            document.removeEventListener('keydown', onKey);
        };
    }, [onClose]);

    if (typeof document === 'undefined') return null;

    return createPortal(
        <div
            className={`fixed inset-0 ${zClass} flex justify-center ${align} bg-black/70 backdrop-blur-sm ${padding} overflow-y-auto`}
            onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
            role="dialog"
            aria-modal="true"
        >
            {children}
        </div>,
        document.body,
    );
}
