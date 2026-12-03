'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { useAuthStore } from '@/lib/store/authStore';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

const ROUTE_MODULE_MAP: Array<{ prefix: string; moduleKey?: string; permission?: string; superAdminOnly?: boolean }> = [
    { prefix: '/dashboard/settings', superAdminOnly: true },
    { prefix: '/dashboard/ai-recommendations', moduleKey: 'ai_recommendations' },
    { prefix: '/dashboard/notifications', moduleKey: 'notifications' },
    { prefix: '/dashboard/memberships', moduleKey: 'memberships' },
    { prefix: '/dashboard/counseling-management', moduleKey: 'counseling' },
    { prefix: '/dashboard/counseling', moduleKey: 'counseling' },
    { prefix: '/dashboard/mentor-groups', permission: 'manage_mentor_groups' },
    { prefix: '/dashboard/community', moduleKey: 'community' },
    { prefix: '/dashboard/analytics', moduleKey: 'analytics' },
    { prefix: '/dashboard/referrals', moduleKey: 'referrals', superAdminOnly: true },
    { prefix: '/dashboard/products', moduleKey: 'products' },
    { prefix: '/dashboard/podcasts', moduleKey: 'podcasts' },
    { prefix: '/dashboard/bookings', moduleKey: 'bookings' },
    { prefix: '/dashboard/revenue', moduleKey: 'revenue' },
    { prefix: '/dashboard/live-sessions', moduleKey: 'courses' },
    { prefix: '/dashboard/viva', moduleKey: 'courses' },
    { prefix: '/dashboard/certificates', moduleKey: 'users' },
    { prefix: '/dashboard/courses', moduleKey: 'courses' },
    { prefix: '/dashboard/offers', moduleKey: 'coupons' },
    { prefix: '/dashboard/coupons', moduleKey: 'coupons' },
    { prefix: '/dashboard/support', moduleKey: 'support' },
    { prefix: '/dashboard/events', moduleKey: 'events' },
    { prefix: '/dashboard/orders', moduleKey: 'orders' },
    { prefix: '/dashboard/users', moduleKey: 'users' },
    { prefix: '/dashboard/plans', moduleKey: 'plans' },
    { prefix: '/dashboard/blogs', moduleKey: 'blogs' },
];

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const { data: session, status } = useSession();
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const user = useAuthStore((state) => state.user);
    const hasPermission = useAuthStore((state) => state.hasPermission);
    const hasOperation = useAuthStore((state) => state.hasOperation);
    const token = useAuthStore((state) => state.token);
    const exchangeGoogleToken = useAuthStore((state) => state.exchangeGoogleToken);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [hasExchanged, setHasExchanged] = useState(false);
    const idToken = (session as { id_token?: string } | null)?.id_token;
    const accessToken = (session as { access_token?: string } | null)?.access_token;
    const hasOAuthToken = Boolean(idToken || accessToken);

    const exchanging =
        status === 'authenticated' &&
        !!session &&
        !token &&
        hasOAuthToken &&
        !hasExchanged;

    useEffect(() => {
        if (!exchanging) return;
        exchangeGoogleToken({ idToken, accessToken })
            .then((result) => {
                setHasExchanged(true);
                if (!result.ok) {
                    const msg = result.message || 'not_admin';
                    console.error('[Admin Auth] Token exchange failed:', msg);
                    signOut({ callbackUrl: `/?error=${encodeURIComponent(msg)}` });
                    router.replace(`/?error=${encodeURIComponent(msg)}`);
                }
            })
            .catch(() => {
                setHasExchanged(true);
            });
    }, [accessToken, exchanging, exchangeGoogleToken, idToken, router]);

    useEffect(() => {
        if (!exchanging && !isAuthenticated && status !== 'loading') {
            router.push('/');
        }
    }, [isAuthenticated, status, exchanging, router]);

    if (status === 'loading' || exchanging || (!isAuthenticated && status === 'authenticated')) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-600">{exchanging ? 'Verifying admin access...' : 'Loading...'}</p>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return null;
    }

    const matchedRoute = ROUTE_MODULE_MAP.find((r) => pathname?.startsWith(r.prefix));
    const routeAuthorized = !matchedRoute
        ? true
        : matchedRoute.superAdminOnly
        ? user?.role === 'super_admin'
        : matchedRoute.moduleKey
        ? user?.role === 'super_admin' || hasOperation(matchedRoute.moduleKey, 'view')
        : matchedRoute.permission
        ? user?.role === 'super_admin' || hasPermission(matchedRoute.permission)
        : true;

    return (
        <div className="flex h-screen bg-gray-50">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />
            <div className="flex-1 flex flex-col overflow-hidden">
                <Header onSidebarToggle={() => setIsSidebarOpen(!isSidebarOpen)} />
                <main className="flex-1 overflow-y-auto p-4 md:p-6">
                    {routeAuthorized ? (
                        children
                    ) : (
                        <div className="max-w-lg mx-auto mt-16 bg-white rounded-xl border border-red-100 shadow-sm p-8 text-center">
                            <h2 className="text-xl font-bold text-gray-900 mb-2">Access Restricted</h2>
                            <p className="text-sm text-gray-600 mb-6">
                                Your admin role does not have view permission for this module. Contact a Super Admin to grant access.
                            </p>
                            <button
                                onClick={() => router.replace('/dashboard')}
                                className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:opacity-90"
                            >
                                Back to Dashboard
                            </button>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
