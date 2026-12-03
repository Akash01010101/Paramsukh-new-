'use client';

import { useEffect, useState, useCallback } from 'react';
import apiClient from '@/lib/api/client';
import toast from 'react-hot-toast';
import { Plus, Edit, Trash2, Search, TicketPercent, X, Save, Calendar, Tag } from 'lucide-react';
import { useAuthStore } from '@/lib/store/authStore';

interface Coupon {
    _id: string;
    code: string;
    description: string;
    discountType: 'percentage' | 'flat';
    discountValue: number;
    maxDiscount?: number | null;
    minOrderValue: number;
    applicableOn: 'all' | 'category' | 'product' | 'shop';
    maxUsageCount?: number | null;
    maxUsagePerUser: number;
    currentUsageCount?: number;
    userRestriction: 'all' | 'specific' | 'new' | 'premium';
    startDate: string;
    endDate: string;
    isActive: boolean;
}

const DEFAULT_FORM = {
    code: '',
    description: '',
    discountType: 'percentage' as 'percentage' | 'flat',
    discountValue: '',
    maxDiscount: '',
    minOrderValue: '0',
    applicableOn: 'all' as 'all' | 'category' | 'product' | 'shop',
    maxUsageCount: '',
    maxUsagePerUser: '1',
    userRestriction: 'all' as 'all' | 'specific' | 'new' | 'premium',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    isActive: true,
};

export default function CouponsPage() {
    const hasOperation = useAuthStore((s) => s.hasOperation);
    const canCreate = hasOperation('coupons', 'create');
    const canEdit = hasOperation('coupons', 'edit');
    const canDelete = hasOperation('coupons', 'delete');

    const [coupons, setCoupons] = useState<Coupon[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState(DEFAULT_FORM);

    const fetchCoupons = useCallback(async () => {
        try {
            setLoading(true);
            const res = await apiClient.get('/api/admin/coupons');
            setCoupons(res.data?.coupons || []);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to fetch coupons');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCoupons();
    }, [fetchCoupons]);

    const openCreate = () => {
        setEditingCoupon(null);
        setFormData(DEFAULT_FORM);
        setIsModalOpen(true);
    };

    const openEdit = (c: Coupon) => {
        setEditingCoupon(c);
        setFormData({
            code: c.code || '',
            description: c.description || '',
            discountType: c.discountType || 'percentage',
            discountValue: String(c.discountValue ?? ''),
            maxDiscount: c.maxDiscount != null ? String(c.maxDiscount) : '',
            minOrderValue: String(c.minOrderValue ?? 0),
            applicableOn: c.applicableOn || 'all',
            maxUsageCount: c.maxUsageCount != null ? String(c.maxUsageCount) : '',
            maxUsagePerUser: String(c.maxUsagePerUser ?? 1),
            userRestriction: c.userRestriction || 'all',
            startDate: c.startDate ? new Date(c.startDate).toISOString().slice(0, 10) : DEFAULT_FORM.startDate,
            endDate: c.endDate ? new Date(c.endDate).toISOString().slice(0, 10) : DEFAULT_FORM.endDate,
            isActive: c.isActive !== false,
        });
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.code.trim() || !formData.description.trim() || !formData.discountValue) {
            toast.error('Code, description, and discount value are required');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                code: formData.code.trim().toUpperCase(),
                description: formData.description.trim(),
                discountType: formData.discountType,
                discountValue: Number(formData.discountValue),
                maxDiscount: formData.maxDiscount ? Number(formData.maxDiscount) : null,
                minOrderValue: Number(formData.minOrderValue) || 0,
                applicableOn: formData.applicableOn,
                maxUsageCount: formData.maxUsageCount ? Number(formData.maxUsageCount) : null,
                maxUsagePerUser: Number(formData.maxUsagePerUser) || 1,
                userRestriction: formData.userRestriction,
                startDate: new Date(`${formData.startDate}T00:00:00.000Z`).toISOString(),
                endDate: new Date(`${formData.endDate}T23:59:59.999Z`).toISOString(),
                isActive: formData.isActive,
            };

            if (editingCoupon) {
                await apiClient.put(`/api/admin/coupons/${editingCoupon._id}`, payload);
                toast.success('Coupon updated successfully');
            } else {
                await apiClient.post('/api/admin/coupons', payload);
                toast.success('Coupon created successfully');
            }
            setIsModalOpen(false);
            fetchCoupons();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save coupon');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this coupon?')) return;
        try {
            await apiClient.delete(`/api/admin/coupons/${id}`);
            toast.success('Coupon deleted');
            setCoupons((prev) => prev.filter((c) => c._id !== id));
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete coupon');
        }
    };

    const filtered = coupons.filter((c) => {
        const q = searchTerm.toLowerCase();
        return c.code?.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q);
    });

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-secondary flex items-center gap-2">
                        <TicketPercent className="w-8 h-8 text-primary" />
                        Coupons & Offers
                    </h1>
                    <p className="text-accent mt-1">Create and manage promotional discount codes for shop orders</p>
                </div>
                {canCreate && (
                    <button
                        onClick={openCreate}
                        className="flex items-center space-x-2 px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg transition font-medium"
                    >
                        <Plus className="w-5 h-5" />
                        <span>Add Coupon</span>
                    </button>
                )}
            </div>

            <div className="bg-white rounded-xl p-4 shadow-md">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-accent" />
                    <input
                        type="text"
                        placeholder="Search by coupon code or description..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-black"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.length === 0 ? (
                    <div className="col-span-full text-center py-12 bg-white rounded-xl shadow text-accent">
                        No coupons found
                    </div>
                ) : (
                    filtered.map((coupon) => {
                        const isExpired = new Date(coupon.endDate) < new Date();
                        return (
                            <div key={coupon._id} className="bg-white rounded-xl shadow-md p-6 border border-gray-100 flex flex-col justify-between space-y-4">
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary/10 text-primary font-bold rounded-lg tracking-wider text-sm">
                                            <Tag className="w-3.5 h-3.5" />
                                            {coupon.code}
                                        </span>
                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                            !coupon.isActive ? 'bg-gray-100 text-gray-600' :
                                            isExpired ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                                        }`}>
                                            {!coupon.isActive ? 'Inactive' : isExpired ? 'Expired' : 'Active'}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-700 mb-3">{coupon.description}</p>
                                    <div className="text-lg font-bold text-secondary">
                                        {coupon.discountType === 'percentage'
                                            ? `${coupon.discountValue}% OFF${coupon.maxDiscount ? ` (up to ₹${coupon.maxDiscount})` : ''}`
                                            : `₹${coupon.discountValue} OFF`}
                                    </div>
                                    <div className="mt-2 space-y-1 text-xs text-gray-500">
                                        <div>Min Order: ₹{coupon.minOrderValue || 0}</div>
                                        <div>Used: {coupon.currentUsageCount || 0}{coupon.maxUsageCount ? ` / ${coupon.maxUsageCount}` : ''} · Per User: {coupon.maxUsagePerUser}</div>
                                        <div className="flex items-center gap-1">
                                            <Calendar className="w-3.5 h-3.5" />
                                            <span>{new Date(coupon.startDate).toLocaleDateString()} – {new Date(coupon.endDate).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                </div>

                                {(canEdit || canDelete) && (
                                    <div className="flex justify-end gap-2 pt-3 border-t">
                                        {canEdit && (
                                            <button
                                                onClick={() => openEdit(coupon)}
                                                className="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg flex items-center gap-1"
                                            >
                                                <Edit className="w-4 h-4" /> Edit
                                            </button>
                                        )}
                                        {canDelete && (
                                            <button
                                                onClick={() => handleDelete(coupon._id)}
                                                className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-1"
                                            >
                                                <Trash2 className="w-4 h-4" /> Delete
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center p-6 border-b sticky top-0 bg-white z-10">
                            <h2 className="text-xl font-bold text-secondary">
                                {editingCoupon ? 'Edit Coupon' : 'Create New Coupon'}
                            </h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Coupon Code *</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.code}
                                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                        className="w-full px-3 py-2 border rounded-lg text-black uppercase"
                                        placeholder="WELCOME20"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Discount Type *</label>
                                    <select
                                        value={formData.discountType}
                                        onChange={(e) => setFormData({ ...formData, discountType: e.target.value as 'percentage' | 'flat' })}
                                        className="w-full px-3 py-2 border rounded-lg text-black bg-white"
                                    >
                                        <option value="percentage">Percentage (%)</option>
                                        <option value="flat">Flat Amount (₹)</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg text-black"
                                    placeholder="20% off on orders above ₹500"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Discount Value *</label>
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        value={formData.discountValue}
                                        onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg text-black"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Max Discount (₹)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.maxDiscount}
                                        onChange={(e) => setFormData({ ...formData, maxDiscount: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg text-black"
                                        placeholder="Optional"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Min Order (₹)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.minOrderValue}
                                        onChange={(e) => setFormData({ ...formData, minOrderValue: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg text-black"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Max Total Uses</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={formData.maxUsageCount}
                                        onChange={(e) => setFormData({ ...formData, maxUsageCount: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg text-black"
                                        placeholder="Unlimited"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Uses Per User</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={formData.maxUsagePerUser}
                                        onChange={(e) => setFormData({ ...formData, maxUsagePerUser: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg text-black"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
                                    <input
                                        type="date"
                                        required
                                        value={formData.startDate}
                                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg text-black"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">End Date *</label>
                                    <input
                                        type="date"
                                        required
                                        value={formData.endDate}
                                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg text-black"
                                    />
                                </div>
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.isActive}
                                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                    className="rounded border-gray-300 text-primary"
                                />
                                <span className="text-sm font-medium text-gray-700">Coupon is Active</span>
                            </label>

                            <div className="flex justify-end gap-3 pt-4 border-t">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-6 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg flex items-center gap-2 disabled:opacity-50"
                                >
                                    <Save className="w-4 h-4" />
                                    <span>{saving ? 'Saving...' : (editingCoupon ? 'Update Coupon' : 'Create Coupon')}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
