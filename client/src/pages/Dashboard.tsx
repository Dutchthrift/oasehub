import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Calendar as CalendarIcon, FolderKanban, Package, Users } from 'lucide-react'

interface Stats {
    totalInventory: number
    activeProjects: number
    draftProjects: number
    totalClients: number
}

export function Dashboard() {
    const { data: stats, isLoading } = useQuery<Stats>({
        queryKey: ['dashboard', 'stats'],
        queryFn: () => api.get('/api/dashboard/stats'),
    })

    const statCards = [
        { label: 'Inventaris items', value: stats?.totalInventory ?? 0, icon: Package, color: 'text-oase-sage' },
        { label: 'Actieve projecten', value: stats?.activeProjects ?? 0, icon: FolderKanban, color: 'text-oase-clay' },
        { label: 'Concepten', value: stats?.draftProjects ?? 0, icon: CalendarIcon, color: 'text-oase-tertiary' },
        { label: 'Klanten', value: stats?.totalClients ?? 0, icon: Users, color: 'text-oase-secondary' },
    ]

    return (
        <div className="p-6 lg:p-10 max-w-7xl mx-auto">
            {/* Header */}
            <div className="mb-10">
                <h1 className="text-4xl font-bold tracking-tight text-oase-primary">Dashboard</h1>
                <p className="text-oase-secondary mt-2 text-lg">Welkom bij OaseHub</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                {statCards.map((stat) => (
                    <div
                        key={stat.label}
                        className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200 border border-border"
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-3xl font-bold text-oase-primary mb-1">
                                    {isLoading ? '...' : stat.value}
                                </p>
                                <p className="text-sm font-medium text-oase-secondary">{stat.label}</p>
                            </div>
                            <div className={`p-3 rounded-full bg-oase-surface ${stat.color}`}>
                                <stat.icon size={24} />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Placeholder sections */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-card rounded-xl p-6 shadow-sm border border-border">
                    <h2 className="text-lg font-medium text-oase-charcoal mb-4">
                        Aankomende projecten
                    </h2>
                    <p className="text-oase-warm-gray text-sm">
                        Nog geen projecten gepland voor de komende 7 dagen.
                    </p>
                </div>

                <div className="bg-card rounded-xl p-6 shadow-sm border border-border">
                    <h2 className="text-lg font-medium text-oase-charcoal mb-4">
                        Recente berichten
                    </h2>
                    <p className="text-oase-warm-gray text-sm">
                        Geen nieuwe berichten.
                    </p>
                </div>
            </div>
        </div>
    )
}
