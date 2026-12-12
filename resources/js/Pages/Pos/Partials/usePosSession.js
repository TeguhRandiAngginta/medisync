import { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import axios from 'axios';
import { consumeAiPosDraft } from '@/Services/aiExtractionClient';

export default function usePosSession(medicines = []) {
    const [cart, setCart] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [dbMedicines, setDbMedicines] = useState(medicines);
    const [payments, setPayments] = useState({ cash: 0, qris: 0, transfer: 0 });
    const [isProcessing, setIsProcessing] = useState(false);
    const [notice, setNotice] = useState('');
    const [showSimulationModal, setShowSimulationModal] = useState(false);
    const [simulationType, setSimulationType] = useState('');
    const [completedSale, setCompletedSale] = useState(null);
    const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState(false);
    const [isFetchingPrescription, setIsFetchingPrescription] = useState(false);
    const [activePrescriptionId, setActivePrescriptionId] = useState(null);
    const [pendingRxMedicine, setPendingRxMedicine] = useState(null);

    const mergeItemsIntoCart = (incoming = []) => {
        setCart((prev) => {
            const next = [...prev];
            incoming.forEach((it) => {
                const idx = next.findIndex((i) => i.medicine_id === it.medicine_id);
                const cap = it.max_stock ?? 9999;
                if (idx >= 0) {
                    next[idx] = { ...next[idx], quantity: Math.min(cap, next[idx].quantity + it.quantity), signa: it.signa || next[idx].signa };
                } else if (cap > 0) {
                    next.push({ ...it, quantity: Math.min(cap, it.quantity) });
                }
            });
            return next;
        });
    };

    useEffect(() => {
        const draft = consumeAiPosDraft();
        if (draft?.items?.length) {
            mergeItemsIntoCart(draft.items);
            setNotice(`${draft.items.length} item hasil verifikasi resep AI ditambahkan ke keranjang kasir.`);
        }
    }, []);

    useEffect(() => {
        if (!searchQuery.trim()) { setDbMedicines(medicines); return undefined; }
        const timer = setTimeout(async () => {
            try {
                const res = await axios.get('/api/pos/medicines', { params: { q: searchQuery } });
                setDbMedicines(res.data);
            } catch { /* pertahankan daftar obat saat ini */ }
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery, medicines]);

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const totalPaid = (payments.cash || 0) + (payments.qris || 0) + (payments.transfer || 0);
    const changeAmount = totalPaid - subtotal;

    const addToCart = (med) => {
        const existing = cart.find((i) => i.medicine_id === med.id);
        if (existing) {
            if (existing.quantity < med.stock) setCart(cart.map((i) => (i.medicine_id === med.id ? { ...i, quantity: i.quantity + 1 } : i)));
            else setNotice(`Stok ${med.name} tidak mencukupi.`);
        } else if (med.stock > 0) {
            setCart([...cart, {
                medicine_id: med.id, name: med.name, sku: med.sku, base_unit: med.base_unit,
                requires_prescription: Boolean(med.requires_prescription),
                quantity: 1, price: Number(med.selling_price), max_stock: med.stock,
            }]);
        }
    };

    const handleSelectMedicine = (med) => {
        if (Boolean(med.requires_prescription) && !activePrescriptionId && !cart.some((i) => i.medicine_id === med.id)) {
            setPendingRxMedicine(med);
            return;
        }
        addToCart(med);
    };

    const updateQuantity = (id, qty) => {
        const item = cart.find((i) => i.medicine_id === id);
        if (!item || qty < 1 || qty > item.max_stock) return;
        setCart(cart.map((i) => (i.medicine_id === id ? { ...i, quantity: qty } : i)));
    };

    const removeFromCart = (id) => setCart(cart.filter((i) => i.medicine_id !== id));

    const handlePullPrescription = async (number) => {
        if (!number) return;
        setIsFetchingPrescription(true);
        try {
            const { data } = await axios.get(route('api.prescriptions.get', number));
            mergeItemsIntoCart(data.items.map((it) => ({
                medicine_id: it.medicine.id, id: it.medicine.id, name: it.medicine.name,
                price: Number(it.medicine.selling_price), quantity: it.quantity,
                max_stock: it.medicine.stock, signa: it.signa, base_unit: it.medicine.base_unit,
            })));
            setActivePrescriptionId(data.id);
            setIsPrescriptionModalOpen(false);
        } catch (err) {
            setNotice(err.response?.data?.message || 'Gagal menarik data resep.');
        } finally {
            setIsFetchingPrescription(false);
        }
    };

    const executeFinalCheckout = () => {
        setIsProcessing(true);
        const parts = [payments.cash > 0 && `Cash: ${payments.cash}`, payments.qris > 0 && `QRIS: ${payments.qris}`, payments.transfer > 0 && `Transfer: ${payments.transfer}`].filter(Boolean);
        const used = [payments.cash > 0 && 'Cash', payments.qris > 0 && 'QRIS', payments.transfer > 0 && 'Transfer'].filter(Boolean);
        const method = parts.length > 1 ? parts.join(' + ') : (used[0] || 'Cash');
        const snap = { items: [...cart], subtotal, paid: totalPaid, change: changeAmount, method };

        router.post(route('pos.store'), {
            cart, paid_amount: totalPaid, change_amount: Math.max(0, changeAmount),
            payment_method: method, payments, prescription_id: activePrescriptionId,
        }, {
            onSuccess: (page) => {
                setCompletedSale({ invoice_number: page.props.flash?.invoice_number || 'INV-SUCCESS', date: new Date().toLocaleString('id-ID'), ...snap });
                setCart([]); setActivePrescriptionId(null); setPayments({ cash: 0, qris: 0, transfer: 0 });
                setSearchQuery(''); setIsProcessing(false); setShowSimulationModal(false);
            },
            onError: () => { setIsProcessing(false); setShowSimulationModal(false); },
        });
    };

    const handleProceedCheckout = () => {
        if (cart.length === 0 || changeAmount < 0) return;
        if (payments.qris > 0 || payments.transfer > 0) {
            setSimulationType(payments.qris > 0 && payments.transfer > 0 ? 'QRIS & Transfer' : (payments.qris > 0 ? 'QRIS' : 'Transfer'));
            setShowSimulationModal(true);
        } else executeFinalCheckout();
    };

    return {
        cart, searchQuery, setSearchQuery, dbMedicines, payments, setPayments, isProcessing,
        notice, setNotice, subtotal, totalPaid, changeAmount, showSimulationModal, setShowSimulationModal,
        simulationType, completedSale, setCompletedSale, isPrescriptionModalOpen, setIsPrescriptionModalOpen,
        isFetchingPrescription, pendingRxMedicine, setPendingRxMedicine,
        addToCart, handleSelectMedicine, updateQuantity, removeFromCart, mergeItemsIntoCart,
        handlePullPrescription, handleProceedCheckout, executeFinalCheckout,
    };
}
