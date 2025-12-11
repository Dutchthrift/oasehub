import { Link, useLocation } from 'wouter'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'
import {
    LayoutDashboard,
    Calendar,
    FolderKanban,
    Package,
    Users,
    MessageSquare,
    LogOut,
    Menu,
    X,
    ListTodo,
} from 'lucide-react'
import { useState } from 'react'

const navItems = [
    { href: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/calendar', icon: Calendar, label: 'Agenda' },
    { href: '/projects', icon: FolderKanban, label: 'Projecten' },
    { href: '/inventory', icon: Package, label: 'Inventaris' },
    { href: '/clients', icon: Users, label: 'Klanten' },
    { href: '/tasks', icon: ListTodo, label: 'Taken' },
    { href: '/inbox', icon: MessageSquare, label: 'Berichten' },
]

export function Sidebar() {
    const [location] = useLocation()
    const { user, logout } = useAuth()
    const [isOpen, setIsOpen] = useState(false)

    return (
        <>
            {/* Mobile menu button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-card shadow-lg"
            >
                {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Overlay */}
            {isOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black/50 z-40"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={cn(
                    'fixed lg:static inset-y-0 left-0 z-40 w-64 border-r border-stone-800',
                    'bg-[#2A2622] text-stone-100 shadow-xl', // Dark Charcoal Background
                    'transform transition-transform duration-200 ease-in-out',
                    'flex flex-col',
                    isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                )}
            >
                {/* Logo */}
                <div className="h-20 flex items-center px-6">
                    <h1 className="text-2xl font-bold tracking-tight text-white">
                        OaseHub
                    </h1>
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-4 py-4 space-y-1">
                    {navItems.map((item) => {
                        const isActive = location === item.href ||
                            (item.href !== '/' && location.startsWith(item.href))

                        return (
                            <Link key={item.href} href={item.href}>
                                <a
                                    onClick={() => setIsOpen(false)}
                                    className={cn(
                                        'flex items-center gap-3 px-4 py-3 rounded-xl',
                                        'transition-all duration-200',
                                        isActive
                                            ? 'bg-white/10 text-white shadow-md backdrop-blur-sm border border-white/5'
                                            : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                                    )}
                                >
                                    <item.icon size={20} className={isActive ? 'text-oase-clay' : 'text-stone-500 group-hover:text-stone-300'} />
                                    <span className="font-medium">{item.label}</span>
                                </a>
                            </Link>
                        )
                    })}
                </nav>

                {/* User section */}
                <div className="p-4 border-t border-stone-800 bg-black/20">
                    <div className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 transition-colors">
                        <div className="w-10 h-10 rounded-full bg-stone-700 flex items-center justify-center text-stone-200 font-medium border border-stone-600">
                            {user?.username?.[0]?.toUpperCase() || '?'}
                        </div>
                        <span className="flex-1 truncate font-medium text-stone-200">{user?.username}</span>
                        <button
                            onClick={logout}
                            className="p-2 rounded-full hover:bg-white/10 text-stone-400 hover:text-red-400 transition-colors"
                            title="Uitloggen"
                        >
                            <LogOut size={18} />
                        </button>
                    </div>
                </div>
            </aside>
        </>
    )
}
