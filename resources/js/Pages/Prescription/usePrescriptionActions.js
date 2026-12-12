import { useState } from 'react';
import { router } from '@inertiajs/react';

export default function usePrescriptionActions(view) {
    const [selectedIds, setSelectedIds] = useState([]);
    const [confirm, setConfirm] = useState(null);

    const opts = { preserveScroll: true };
    const close = () => setConfirm(null);
    const done = { onSuccess: () => setSelectedIds([]), onFinish: close };

    const switchView = (next) => {
        setSelectedIds([]);
        router.get(route('prescriptions.index'), next === 'active' ? {} : { view: next }, { ...opts, replace: true });
    };

    const toggleOne = (id) => setSelectedIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    const toggleAll = (rows) => (e) => setSelectedIds(e.target.checked ? rows.map((r) => r.id) : []);

    const restore = (id) => router.post(route('prescriptions.restore', id), {}, opts);

    const runConfirm = () => {
        if (!confirm) return;
        if (confirm.type === 'delete') router.delete(route('prescriptions.destroy', confirm.target.id), { ...opts, onFinish: close });
        if (confirm.type === 'bulkDelete') router.post(route('prescriptions.bulk-destroy'), { ids: selectedIds }, { ...opts, ...done });
        if (confirm.type === 'bulkRestore') router.post(route('prescriptions.bulk-restore'), { ids: selectedIds }, { ...opts, ...done });
    };

    return { selectedIds, confirm, setConfirm, close, switchView, toggleOne, toggleAll, restore, runConfirm, view };
}
