'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import apiClient from '@/lib/api/client';

export interface MembershipPlanOption {
    _id: string;
    title: string;
    slug: string;
    status?: string;
}

interface MembershipAccessSelectorProps {
    accessType: 'free' | 'membership' | 'paid';
    requiredMemberships: string[];
    onAccessTypeChange: (value: 'free' | 'membership' | 'paid') => void;
    onMembershipsChange: (ids: string[]) => void;
    allowPaid?: boolean;
    paidLabel?: string;
    freeLabel?: string;
}

export default function MembershipAccessSelector({
    accessType,
    requiredMemberships,
    onAccessTypeChange,
    onMembershipsChange,
    allowPaid = false,
    paidLabel = 'Paid (One-Time)',
    freeLabel = 'Free (All Users)',
}: MembershipAccessSelectorProps) {
    const [plans, setPlans] = useState<MembershipPlanOption[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await apiClient.get('/api/membership-plans');
                const raw = res.data?.data;
                const list: MembershipPlanOption[] = Array.isArray(raw)
                    ? raw
                    : Array.isArray(raw?.plans)
                    ? raw.plans
                    : [];
                if (mounted) {
                    setPlans(list.filter((p) => p.status !== 'archived'));
                }
            } catch {
                if (mounted) setPlans([]);
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => {
            mounted = false;
        };
    }, []);

    const togglePlan = (planId: string) => {
        if (requiredMemberships.includes(planId)) {
            onMembershipsChange(requiredMemberships.filter((id) => id !== planId));
        } else {
            onMembershipsChange([...requiredMemberships, planId]);
        }
    };

    return (
        <div className="space-y-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
            <div>
                <label className="block text-sm font-medium text-gray-800 mb-1.5">
                    Access Control
                </label>
                <select
                    value={accessType}
                    onChange={(e) => onAccessTypeChange(e.target.value as 'free' | 'membership' | 'paid')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-black text-sm focus:ring-2 focus:ring-primary outline-none"
                >
                    <option value="free">{freeLabel}</option>
                    <option value="membership">Selected Membership Plans Only</option>
                    {allowPaid && <option value="paid">{paidLabel}</option>}
                </select>
            </div>

            {accessType === 'membership' && (
                <div>
                    <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                        Allowed Membership Plans *
                    </label>
                    {loading ? (
                        <div className="flex items-center gap-2 text-sm text-gray-500 py-2">
                            <Loader2 className="w-4 h-4 animate-spin" /> Loading membership plans...
                        </div>
                    ) : plans.length === 0 ? (
                        <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded">
                            No active membership plans found. Create a plan in Plans first.
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {plans.map((plan) => {
                                const checked = requiredMemberships.includes(plan._id);
                                return (
                                    <label
                                        key={plan._id}
                                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition ${
                                            checked
                                                ? 'border-blue-500 bg-blue-50 text-blue-900'
                                                : 'border-gray-200 bg-white text-gray-800 hover:bg-gray-50'
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => togglePlan(plan._id)}
                                            className="rounded border-gray-300 text-blue-600"
                                        />
                                        <div className="min-w-0">
                                            <div className="text-sm font-medium truncate">{plan.title}</div>
                                            <div className="text-[11px] text-gray-500 truncate">{plan.slug}</div>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
