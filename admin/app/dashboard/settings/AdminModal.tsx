'use client';

import { useState, useEffect } from 'react';
import apiClient from '@/lib/api/client';
import toast from 'react-hot-toast';
import { X, User, Mail, Lock, Shield, CheckSquare } from 'lucide-react';
import PermissionScopePicker from './PermissionScopePicker';
import type { AdminOperation, OperationPermissionsMap } from '@/lib/store/authStore';

const OPERATIONS: { key: AdminOperation; label: string }[] = [
    { key: 'view', label: 'View' },
    { key: 'create', label: 'Create' },
    { key: 'edit', label: 'Edit' },
    { key: 'delete', label: 'Delete' },
];

const MODULE_OPTIONS: { key: string; label: string }[] = [
    { key: 'users', label: 'Users' },
    { key: 'memberships', label: 'Memberships' },
    { key: 'plans', label: 'Plans' },
    { key: 'courses', label: 'Courses' },
    { key: 'podcasts', label: 'Podcasts' },
    { key: 'blogs', label: 'Blogs' },
    { key: 'events', label: 'Events' },
    { key: 'counseling', label: 'Counseling' },
    { key: 'bookings', label: 'Bookings' },
    { key: 'products', label: 'Products' },
    { key: 'orders', label: 'Orders' },
    { key: 'coupons', label: 'Coupons & Offers' },
    { key: 'community', label: 'Community' },
    { key: 'notifications', label: 'Notifications' },
    { key: 'support', label: 'Support' },
    { key: 'analytics', label: 'Analytics' },
    { key: 'revenue', label: 'Revenue' },
    { key: 'referrals', label: 'Referrals' },
    { key: 'ai_recommendations', label: 'AI Recommendations' },
];

const ROLE_PRESETS: Record<string, { label: string; perms: OperationPermissionsMap }> = {
    content_manager: {
        label: 'Content Manager',
        perms: {
            courses: { view: true, create: true, edit: true, delete: false },
            podcasts: { view: true, create: true, edit: true, delete: false },
            blogs: { view: true, create: true, edit: true, delete: false },
            events: { view: true, create: true, edit: true, delete: false },
            notifications: { view: true, create: true, edit: false, delete: false },
        },
    },
    shop_manager: {
        label: 'Shop & Orders Manager',
        perms: {
            products: { view: true, create: true, edit: true, delete: true },
            orders: { view: true, create: false, edit: true, delete: false },
            coupons: { view: true, create: true, edit: true, delete: true },
        },
    },
    support_community: {
        label: 'Support & Community',
        perms: {
            users: { view: true, create: false, edit: false, delete: false },
            community: { view: true, create: true, edit: true, delete: true },
            support: { view: true, create: false, edit: true, delete: false },
            bookings: { view: true, create: false, edit: true, delete: false },
            counseling: { view: true, create: false, edit: false, delete: false },
        },
    },
};

const PERMISSION_OPTIONS: { value: string; label: string }[] = [
    { value: 'manage_users', label: 'Manage Users' },
    { value: 'manage_courses', label: 'Manage Courses' },
    { value: 'manage_events', label: 'Manage Events' },
    { value: 'manage_community', label: 'Manage Community' },
    { value: 'manage_mentor_groups', label: 'Manage Mentor Groups' },
    { value: 'manage_shop', label: 'Manage Shop' },
    { value: 'manage_orders', label: 'Manage Orders' },
    { value: 'manage_content', label: 'Manage Content (Videos, PDFs)' },
    { value: 'manage_admins', label: 'Manage Admins' },
    { value: 'view_analytics', label: 'View Analytics' },
];

type ScopePermission = 'manage_courses' | 'manage_events' | 'manage_community' | 'manage_mentor_groups';
type PermissionScope = { mode: 'all' | 'selected'; ids: string[] };

const SCOPABLE: Record<ScopePermission, { allLabel: string; selectedLabel: string }> = {
    manage_courses: { allLabel: 'All courses', selectedLabel: 'Selected courses' },
    manage_events: { allLabel: 'All events', selectedLabel: 'Selected events' },
    manage_community: { allLabel: 'All communities', selectedLabel: 'Selected communities' },
    manage_mentor_groups: { allLabel: 'All mentor groups', selectedLabel: 'Selected mentor groups' },
};

const isScopable = (permission: string): permission is ScopePermission =>
    Object.prototype.hasOwnProperty.call(SCOPABLE, permission);

const emptyScope = (): PermissionScope => ({ mode: 'all', ids: [] });

const buildScopes = (admin: AdminUser | null | undefined, permissions: string[]) => {
    const scopes: Record<string, PermissionScope> = {};
    for (const permission of permissions) {
        if (!isScopable(permission)) continue;
        const current = admin?.permissionScopes?.[permission];
        scopes[permission] = current
            ? { mode: current.mode === 'selected' ? 'selected' : 'all', ids: (current.ids || []).map(String) }
            : emptyScope();
    }
    return scopes;
};

export interface AdminUser {
    _id: string;
    name: string;
    email: string;
    role: 'super_admin' | 'admin';
    roleLabel?: string;
    permissions: string[];
    permissionScopes?: Record<string, PermissionScope>;
    operationPermissions?: OperationPermissionsMap;
    isActive?: boolean;
}

interface AdminModalProps {
    isOpen: boolean;
    onClose: () => void;
    admin?: AdminUser | null;
    onSuccess: () => void;
}

export default function AdminModal({ isOpen, onClose, admin, onSuccess }: AdminModalProps) {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'admin' as 'super_admin' | 'admin',
        roleLabel: '',
        permissions: [] as string[],
        permissionScopes: {} as Record<string, PermissionScope>,
        operationPermissions: {} as OperationPermissionsMap,
        isActive: true,
    });
    const [loading, setLoading] = useState(false);
    const [pickerPermission, setPickerPermission] = useState<ScopePermission | null>(null);

    useEffect(() => {
        if (admin) {
            const permissions = admin.permissions || [];
            setFormData({
                name: admin.name || '',
                email: admin.email || '',
                password: '',
                role: admin.role || 'admin',
                roleLabel: admin.roleLabel || '',
                permissions,
                permissionScopes: buildScopes(admin, permissions),
                operationPermissions: admin.operationPermissions || {},
                isActive: admin.isActive ?? true,
            });
        } else {
            setFormData({
                name: '',
                email: '',
                password: '',
                role: 'admin',
                roleLabel: '',
                permissions: [],
                permissionScopes: {},
                operationPermissions: {},
                isActive: true,
            });
        }
        setPickerPermission(null);
    }, [admin, isOpen]);

    if (!isOpen) return null;

    const toggleOperation = (moduleKey: string, op: AdminOperation) => {
        setFormData((prev) => {
            const currentModule = prev.operationPermissions[moduleKey] || {};
            const nextVal = !currentModule[op];
            const updatedModule: Partial<Record<AdminOperation, boolean>> = {
                ...currentModule,
                [op]: nextVal,
            };
            // Enabling create/edit/delete implies view access
            if (nextVal && op !== 'view') {
                updatedModule.view = true;
            }
            // Disabling view disables create/edit/delete
            if (!nextVal && op === 'view') {
                updatedModule.create = false;
                updatedModule.edit = false;
                updatedModule.delete = false;
            }
            return {
                ...prev,
                operationPermissions: {
                    ...prev.operationPermissions,
                    [moduleKey]: updatedModule,
                },
            };
        });
    };

    const toggleModuleAll = (moduleKey: string) => {
        setFormData((prev) => {
            const current = prev.operationPermissions[moduleKey] || {};
            const allChecked = OPERATIONS.every((o) => !!current[o.key]);
            const nextState = !allChecked;
            return {
                ...prev,
                operationPermissions: {
                    ...prev.operationPermissions,
                    [moduleKey]: {
                        view: nextState,
                        create: nextState,
                        edit: nextState,
                        delete: nextState,
                    },
                },
            };
        });
    };

    const applyPreset = (presetKey: string) => {
        const preset = ROLE_PRESETS[presetKey];
        if (!preset) return;
        const fresh: OperationPermissionsMap = {};
        for (const mod of MODULE_OPTIONS) {
            const p = preset.perms[mod.key];
            fresh[mod.key] = p
                ? { view: !!p.view, create: !!p.create, edit: !!p.edit, delete: !!p.delete }
                : { view: false, create: false, edit: false, delete: false };
        }
        setFormData((prev) => ({
            ...prev,
            roleLabel: preset.label,
            operationPermissions: fresh,
        }));
    };

    const togglePermission = (perm: string) => {
        setFormData((prev) => {
            const isRemoving = prev.permissions.includes(perm);
            const permissions = isRemoving
                ? prev.permissions.filter((p) => p !== perm)
                : [...prev.permissions, perm];
            const permissionScopes = { ...prev.permissionScopes };

            if (isRemoving) {
                delete permissionScopes[perm];
            } else if (isScopable(perm)) {
                permissionScopes[perm] = permissionScopes[perm] || emptyScope();
            }

            return { ...prev, permissions, permissionScopes };
        });
    };

    const updateScope = (permission: ScopePermission, next: PermissionScope) => {
        setFormData((prev) => ({
            ...prev,
            permissionScopes: { ...prev.permissionScopes, [permission]: next },
        }));
    };

    const getScope = (permission: string) => formData.permissionScopes[permission] || emptyScope();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            // Normalize operationPermissions so every configured module has explicit booleans
            const normalizedOps: OperationPermissionsMap = {};
            for (const mod of MODULE_OPTIONS) {
                const cur = formData.operationPermissions[mod.key] || {};
                normalizedOps[mod.key] = {
                    view: !!cur.view,
                    create: !!cur.create,
                    edit: !!cur.edit,
                    delete: !!cur.delete,
                };
            }

            if (admin?._id) {
                await apiClient.put(`/api/admin/users/${admin._id}`, {
                    name: formData.name,
                    email: formData.email,
                    role: formData.role,
                    roleLabel: formData.roleLabel.trim(),
                    permissions: formData.permissions,
                    permissionScopes: formData.permissionScopes,
                    operationPermissions: normalizedOps,
                    isActive: formData.isActive,
                });
                toast.success('Admin updated successfully');
            } else {
                await apiClient.post('/api/admin/users', {
                    name: formData.name,
                    email: formData.email,
                    ...(formData.password?.trim() ? { password: formData.password } : {}),
                    role: formData.role,
                    roleLabel: formData.roleLabel.trim(),
                    permissions: formData.permissions,
                    permissionScopes: formData.permissionScopes,
                    operationPermissions: normalizedOps,
                });
                toast.success('Admin added. They can sign in with Google using this email.');
            }
            onSuccess();
            onClose();
        } catch (error: unknown) {
            const err = error as { response?: { data?: { message?: string } } };
            toast.error(err.response?.data?.message || 'Failed to save admin');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-3xl shadow-xl overflow-hidden max-h-[90vh] overflow-y-auto">
                <div className="px-6 py-4 border-b flex items-center justify-between bg-gray-50 sticky top-0 z-10">
                    <h2 className="text-xl font-bold text-gray-800">
                        {admin ? 'Edit Admin & Permissions' : 'Add Admin & Assign Permissions'}
                    </h2>
                    <button type="button" onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-black"
                                    placeholder="Admin name"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="email"
                                    required
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-black"
                                    placeholder="admin@example.com"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Password {admin ? '(optional)' : '(optional)'}
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-black"
                                    placeholder={admin ? '••••••••' : 'Google sign-in if blank'}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">System Role</label>
                            <div className="relative">
                                <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <select
                                    value={formData.role}
                                    onChange={(e) => setFormData({ ...formData, role: e.target.value as 'super_admin' | 'admin' })}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none appearance-none bg-white text-black"
                                >
                                    <option value="admin">Admin (Custom Permissions)</option>
                                    <option value="super_admin">Super Admin (Full Access)</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Role Label</label>
                            <input
                                type="text"
                                value={formData.roleLabel}
                                onChange={(e) => setFormData({ ...formData, roleLabel: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-black"
                                placeholder="e.g. Content Manager"
                            />
                        </div>
                    </div>

                    {formData.role === 'admin' && (
                        <div className="space-y-4">
                            <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                                        <CheckSquare className="w-4 h-4" />
                                        Operation Permissions per Section
                                    </label>
                                    <div className="flex flex-wrap gap-1.5">
                                        <span className="text-xs text-gray-500 self-center mr-1">Role Presets:</span>
                                        {Object.entries(ROLE_PRESETS).map(([key, preset]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => applyPreset(key)}
                                                className="px-2.5 py-1 text-xs font-medium bg-gray-100 hover:bg-primary/10 text-gray-700 hover:text-primary rounded-md border border-gray-200 transition"
                                            >
                                                {preset.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="border rounded-lg overflow-hidden">
                                    <div className="max-h-60 overflow-y-auto">
                                        <table className="w-full text-sm">
                                            <thead className="bg-gray-50 border-b sticky top-0">
                                                <tr>
                                                    <th className="text-left px-3 py-2 font-semibold text-gray-700">Section</th>
                                                    {OPERATIONS.map((op) => (
                                                        <th key={op.key} className="text-center px-2 py-2 font-semibold text-gray-700">
                                                            {op.label}
                                                        </th>
                                                    ))}
                                                    <th className="text-center px-2 py-2 font-semibold text-gray-700">All</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {MODULE_OPTIONS.map((mod) => {
                                                    const modPerms = formData.operationPermissions[mod.key] || {};
                                                    const allSelected = OPERATIONS.every((op) => !!modPerms[op.key]);
                                                    return (
                                                        <tr key={mod.key} className="hover:bg-gray-50/70">
                                                            <td className="px-3 py-2 font-medium text-gray-800">{mod.label}</td>
                                                            {OPERATIONS.map((op) => (
                                                                <td key={op.key} className="text-center px-2 py-2">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={!!modPerms[op.key]}
                                                                        onChange={() => toggleOperation(mod.key, op.key)}
                                                                        className="rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                                                                    />
                                                                </td>
                                                            ))}
                                                            <td className="text-center px-2 py-2">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={allSelected}
                                                                    onChange={() => toggleModuleAll(mod.key)}
                                                                    className="rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                                                                />
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                    <CheckSquare className="w-4 h-4" />
                                    Legacy Permissions &amp; Item Scopes
                                </label>
                                <div className="space-y-2 p-3 bg-gray-50 rounded-lg border max-h-48 overflow-y-auto">
                                    {PERMISSION_OPTIONS.map((opt) => {
                                        const checked = formData.permissions.includes(opt.value);
                                        const scopePermission = isScopable(opt.value) ? opt.value : null;
                                        const scope = scopePermission ? getScope(scopePermission) : null;

                                        return (
                                            <div key={opt.value} className="rounded-lg border border-gray-200 bg-white px-3 py-2">
                                                <label className="flex items-center gap-2 cursor-pointer text-sm">
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => togglePermission(opt.value)}
                                                        className="rounded border-gray-300 text-primary focus:ring-primary"
                                                    />
                                                    <span className="text-gray-700">{opt.label}</span>
                                                </label>

                                                {checked && scope && scopePermission ? (
                                                    <div className="mt-2 ml-6 flex flex-wrap items-center gap-2">
                                                        <select
                                                            value={scope.mode}
                                                            onChange={(event) => updateScope(scopePermission, {
                                                                ...scope,
                                                                mode: event.target.value as 'all' | 'selected',
                                                            })}
                                                            className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 outline-none focus:border-primary"
                                                        >
                                                            <option value="all">{SCOPABLE[scopePermission].allLabel}</option>
                                                            <option value="selected">{SCOPABLE[scopePermission].selectedLabel}</option>
                                                        </select>

                                                        {scope.mode === 'selected' ? (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setPickerPermission(scopePermission)}
                                                                    className="rounded-md border border-primary/30 bg-primary/5 px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10"
                                                                >
                                                                    {scope.ids.length > 0 ? `${scope.ids.length} selected` : 'Choose'}
                                                                </button>
                                                                <span className="text-[11px] text-gray-500">Existing items only</span>
                                                            </>
                                                        ) : null}
                                                    </div>
                                                ) : null}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {admin && (
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                            <span className="text-sm font-medium text-gray-700">Account Active</span>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.isActive}
                                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500" />
                            </label>
                        </div>
                    )}

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-lg font-medium transition shadow-lg shadow-primary/30 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>Saving...</span>
                                </>
                            ) : (
                                <span>{admin ? 'Update Admin' : 'Create Admin'}</span>
                            )}
                        </button>
                    </div>
                </form>
            </div>

            <PermissionScopePicker
                isOpen={Boolean(pickerPermission)}
                permission={pickerPermission}
                selectedIds={pickerPermission ? getScope(pickerPermission).ids : []}
                onClose={() => setPickerPermission(null)}
                onSave={(ids) => {
                    if (pickerPermission) {
                        updateScope(pickerPermission, { mode: 'selected', ids });
                    }
                }}
            />
        </div>
    );
}
