import { useState } from 'react';
import axios from 'axios';

export default function usePurchaseQuickAdd({
    supplierTypes = [],
    categories = [],
    data,
    setData,
    setSupplierList,
    setMedicineList,
    unregisteredSupplier,
    setUnregisteredSupplier,
    setHeaderConfidences,
    setAlertInfo,
}) {
    const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
    const [supplierForm, setSupplierForm] = useState({
        supplier_type_id: '', code: '', name: '', contact_person: '', phone: '', email: '', address: '',
    });
    const [isSavingSupplier, setIsSavingSupplier] = useState(false);

    const [isMedicineModalOpen, setIsMedicineModalOpen] = useState(false);
    const [targetItemIndex, setTargetItemIndex] = useState(null);
    const [medicineForm, setMedicineForm] = useState({
        name: '', generic_name: '', sku: '', barcode: '', medicine_category_id: '',
        supplier_id: '', rack_id: '', dosage_form: '', dosage_strength: '',
        requires_prescription: false, base_unit: 'Tablet', selling_price: '', min_stock: 5, max_stock: '', is_active: true,
    });
    const [isSavingMedicine, setIsSavingMedicine] = useState(false);

    const openSupplierModal = () => {
        const defaultType = supplierTypes[0];
        const rnd = Math.floor(100 + Math.random() * 900);
        setSupplierForm({
            supplier_type_id: defaultType ? defaultType.id : '',
            code: defaultType ? `${defaultType.prefix_code}-${rnd}` : '',
            name: unregisteredSupplier?.name || '',
            contact_person: '', phone: '', email: '',
            address: unregisteredSupplier?.address || '',
        });
        setIsSupplierModalOpen(true);
    };

    const saveSupplier = async (e) => {
        e.preventDefault();
        setIsSavingSupplier(true);
        try {
            const res = await axios.post(route('api.suppliers.quick-store'), supplierForm);
            const newSupplier = res.data.supplier;
            setSupplierList((prev) => [newSupplier, ...prev]);
            setData('supplier_id', newSupplier.id);
            setHeaderConfidences((prev) => ({ ...prev, supplier_id: 1.0 }));
            setUnregisteredSupplier(null);
            setIsSupplierModalOpen(false);
            setAlertInfo({ show: true, message: res.data.message, type: 'success' });
        } catch (err) {
            setAlertInfo({ show: true, message: err.response?.data?.message || 'Gagal mendaftarkan pemasok baru.', type: 'error' });
        } finally {
            setIsSavingSupplier(false);
        }
    };

    const openMedicineModal = (index, item) => {
        setTargetItemIndex(index);
        const suggestedPrice = item.purchase_price > 0 ? Math.ceil((item.purchase_price * 1.2) / 500) * 500 : '';
        setMedicineForm({
            name: item.raw_name || '', generic_name: '', sku: '', barcode: '',
            medicine_category_id: categories[0]?.id || '', supplier_id: data.supplier_id || '', rack_id: '',
            dosage_form: '', dosage_strength: '', requires_prescription: false,
            base_unit: item.uom || 'Tablet', selling_price: suggestedPrice, min_stock: 5, max_stock: '', is_active: true,
        });
        setIsMedicineModalOpen(true);
    };

    const saveMedicine = async (e) => {
        e.preventDefault();
        setIsSavingMedicine(true);
        try {
            const res = await axios.post(route('api.products.quick-store'), medicineForm);
            const newMed = res.data.medicine;
            setMedicineList((prev) => [newMed, ...prev]);
            if (targetItemIndex !== null) {
                const updated = [...data.items];
                updated[targetItemIndex] = {
                    ...updated[targetItemIndex],
                    medicine_id: newMed.id,
                    uom: newMed.base_unit || updated[targetItemIndex].uom,
                    field_confidences: { ...(updated[targetItemIndex].field_confidences || {}), medicine_id: 1.0 },
                };
                setData('items', updated);
            }
            setIsMedicineModalOpen(false);
            setAlertInfo({ show: true, message: res.data.message, type: 'success' });
        } catch (err) {
            setAlertInfo({ show: true, message: err.response?.data?.message || 'Gagal menyimpan obat baru.', type: 'error' });
        } finally {
            setIsSavingMedicine(false);
        }
    };

    return {
        isSupplierModalOpen, setIsSupplierModalOpen, supplierForm, setSupplierForm, isSavingSupplier, openSupplierModal, saveSupplier,
        isMedicineModalOpen, setIsMedicineModalOpen, medicineForm, setMedicineForm, isSavingMedicine, openMedicineModal, saveMedicine,
    };
}
