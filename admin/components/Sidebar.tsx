'use client';

import {
    Users,
    BookOpen,
    Calendar,
    ShoppingCart,
    Package,
    MessageSquare,
    Bell,
    ClipboardList,
    Home,
    Crown,
    Mic,
    Settings,
    BarChart3,
    Headphones,
    FileText,
    X,
    DollarSign,
    Brain,
    TicketPercent
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/store/authStore';

interface SidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

interface MenuItem {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    href: string;
    /** Only super_admin sees this item */
    superAdminOnly?: boolean;
    /** Granular module key checked via hasOperation(moduleKey, 'view') */
    moduleKey?: string;
}

const menuItems: MenuItem[] = [
    { icon: Home, label: 'Dashboard', href: '/dashboard' },
    { icon: BarChart3, label: 'Analytics', href: '/dashboard/analytics', moduleKey: 'analytics' },
    { icon: DollarSign, label: 'Revenue', href: '/dashboard/revenue', moduleKey: 'revenue' },
    { icon: Users, label: 'Users', href: '/dashboard/users', moduleKey: 'users' },
    { icon: Crown, label: 'Referrals', href: '/dashboard/referrals', moduleKey: 'referrals' },
    { icon: Crown, label: 'Memberships', href: '/dashboard/memberships', moduleKey: 'memberships' },
    { icon: Crown, label: 'Plans', href: '/dashboard/plans', moduleKey: 'plans' },
    { icon: BookOpen, label: 'Courses', href: '/dashboard/courses', moduleKey: 'courses' },
    { icon: Mic, label: 'Podcasts', href: '/dashboard/podcasts', moduleKey: 'podcasts' },
    { icon: FileText, label: 'Blogs', href: '/dashboard/blogs', moduleKey: 'blogs' },
    { icon: Calendar, label: 'Events', href: '/dashboard/events', moduleKey: 'events' },
    { icon: ShoppingCart, label: 'Products', href: '/dashboard/products', moduleKey: 'products' },
    { icon: TicketPercent, label: 'Coupons & Offers', href: '/dashboard/coupons', moduleKey: 'coupons' },
    { icon: Package, label: 'Orders', href: '/dashboard/orders', moduleKey: 'orders' },
    { icon: ClipboardList, label: 'Bookings', href: '/dashboard/bookings', moduleKey: 'bookings' },
    { icon: MessageSquare, label: 'Community', href: '/dashboard/community', moduleKey: 'community' },
    { icon: MessageSquare, label: 'Counseling', href: '/dashboard/counseling', moduleKey: 'counseling' },
    { icon: Headphones, label: 'Support', href: '/dashboard/support', moduleKey: 'support' },
    { icon: Bell, label: 'Notifications', href: '/dashboard/notifications', moduleKey: 'notifications' },
    { icon: Brain, label: 'AI Recommendations', href: '/dashboard/ai-recommendations', moduleKey: 'ai_recommendations' },
    { icon: Settings, label: 'Settings', href: '/dashboard/settings', superAdminOnly: true },
];

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
    const pathname = usePathname();
    const user = useAuthStore((s) => s.user);
    const hasOperation = useAuthStore((s) => s.hasOperation);
    const isSuperAdmin = user?.role === 'super_admin';

    return (
        <>
            {/* Mobile Backdrop */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
                    onClick={onClose}
                />
            )}

            {/* Sidebar Container */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 w-64 bg-secondary text-white flex flex-col 
                transition-transform duration-300 ease-in-out
                md:relative md:translate-x-0
                ${isOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                {/* Close Button (Mobile Only) */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-white/50 hover:text-white md:hidden"
                >
                    <X className="w-6 h-6" />
                </button>
                {/* Logo */}
                <div className="p-6 border-b border-secondary-light flex flex-col items-center">
                    <div className="relative w-full h-24 mb-2">
                        <Image
                            src="/paramsukh.png"
                            alt="ParamSukh Logo"
                            fill
                            className="object-contain"
                            priority
                        />
                    </div>
                    <p className="text-sm text-accent-light">Admin Panel</p>
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto py-4">
                    <ul className="space-y-1 px-3">
                        {menuItems.map((item) => {
                            if (item.superAdminOnly && !isSuperAdmin) return null;
                            if (item.moduleKey && !isSuperAdmin && !hasOperation(item.moduleKey, 'view')) return null;
                            const Icon = item.icon;
                            const isActive = pathname === item.href;

                            return (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${isActive
                                            ? 'bg-primary text-white shadow-lg'
                                            : 'text-accent-light hover:bg-secondary-light hover:text-white'
                                            }`}
                                    >
                                        <Icon className="w-5 h-5" />
                                        <span className="font-medium">{item.label}</span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                {/* Footer */}
                <div className="p-4 border-t border-secondary-light">
                    <p className="text-xs text-accent-light text-center">
                        © 2026 ParamSukh
                    </p>
                </div>
            </aside>
        </>
    );
}
