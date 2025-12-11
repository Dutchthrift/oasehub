import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import {
    CheckCircle2,
    Circle,
    Calendar,
    Flag,
    Plus,
    Search,
    Filter,
    ListTodo,
    ChevronDown
} from 'lucide-react'
import { Task } from '@/types'
import { format, isPast, isToday, isTomorrow } from 'date-fns'
import { nl } from 'date-fns/locale'

export function Tasks() {
    const queryClient = useQueryClient()
    const [filterStatus, setFilterStatus] = useState<'open' | 'completed' | 'all'>('open')
    const [filterPriority, setFilterPriority] = useState<string | null>(null)
    const [sortBy, setSortBy] = useState<'priority' | 'date'>('priority')
    const [quickAddTitle, setQuickAddTitle] = useState('')
    const [quickAddPriority, setQuickAddPriority] = useState<'high' | 'medium' | 'low'>('medium')

    // Fetch Tasks
    const { data: tasks, isLoading } = useQuery<Task[]>({
        queryKey: ['tasks', filterStatus, filterPriority],
        queryFn: () => {
            const params = new URLSearchParams()
            if (filterStatus !== 'all') params.append('status', filterStatus)
            if (filterPriority) params.append('priority', filterPriority)
            return api.get(`/api/tasks?${params.toString()}`)
        },
    })

    // Mutations
    const createTaskMutation = useMutation({
        mutationFn: (newTask: { title: string; priority: string }) => api.post('/api/tasks', newTask),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] })
            setQuickAddTitle('')
        },
    })

    const toggleCompleteMutation = useMutation({
        mutationFn: ({ id, isCompleted }: { id: number; isCompleted: boolean }) =>
            api.patch(`/api/tasks/${id}`, { isCompleted }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
    })

    const updatePriorityMutation = useMutation({
        mutationFn: ({ id, priority }: { id: number; priority: string }) =>
            api.patch(`/api/tasks/${id}`, { priority }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
    })

    // Handlers
    const handleQuickAdd = (e: React.FormEvent) => {
        e.preventDefault()
        if (!quickAddTitle.trim()) return
        createTaskMutation.mutate({ title: quickAddTitle, priority: quickAddPriority })
    }

    const sortTasks = (taskList: Task[] | undefined) => {
        if (!taskList) return []
        return [...taskList].sort((a, b) => {
            if (sortBy === 'priority') {
                const priorityOrder = { high: 0, medium: 1, low: 2 }
                const pDiff = priorityOrder[a.priority as keyof typeof priorityOrder] - priorityOrder[b.priority as keyof typeof priorityOrder]
                if (pDiff !== 0) return pDiff
            }
            // Secondary sort by date (or primary if selected)
            if (!a.dueDate) return 1
            if (!b.dueDate) return -1
            return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
        })
    }

    const sortedTasks = sortTasks(tasks)

    // Helper for date formatting
    const formatDate = (dateString?: string) => {
        if (!dateString) return null
        const date = new Date(dateString)
        if (isToday(date)) return 'Vandaag'
        if (isTomorrow(date)) return 'Morgen'
        return format(date, 'd MMM', { locale: nl })
    }

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'high': return 'text-red-500 bg-red-50 border-red-200'
            case 'medium': return 'text-orange-500 bg-orange-50 border-orange-200'
            case 'low': return 'text-blue-500 bg-blue-50 border-blue-200'
            default: return 'text-gray-500 bg-gray-50 border-gray-200'
        }
    }

    return (
        <div className="h-full flex flex-col max-w-5xl mx-auto w-full p-4 lg:p-8">
            {/* Header */}
            <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-oase-primary flex items-center gap-3">
                        <ListTodo className="h-8 w-8 text-oase-clay" />
                        Mijn Taken
                    </h1>
                    <p className="text-oase-secondary mt-1">
                        Beheer je openstaande taken en deadlines.
                    </p>
                </div>

                <div className="flex items-center gap-2 bg-white rounded-lg p-1 border shadow-sm">
                    <button
                        onClick={() => setFilterStatus('open')}
                        className={cn(
                            "px-4 py-2 rounded-md text-sm font-medium transition-all",
                            filterStatus === 'open' ? "bg-oase-primary text-white shadow-sm" : "text-oase-secondary hover:bg-stone-50"
                        )}
                    >
                        Open
                    </button>
                    <button
                        onClick={() => setFilterStatus('completed')}
                        className={cn(
                            "px-4 py-2 rounded-md text-sm font-medium transition-all",
                            filterStatus === 'completed' ? "bg-oase-primary text-white shadow-sm" : "text-oase-secondary hover:bg-stone-50"
                        )}
                    >
                        Voltooid
                    </button>
                </div>
            </div>

            {/* Quick Add Bar */}
            <div className="bg-white rounded-xl shadow-lg border border-border p-4 mb-8 transform transition-all hover:shadow-xl ring-1 ring-black/5">
                <form onSubmit={handleQuickAdd} className="flex items-center gap-4">
                    <div className="p-2 bg-oase-mist rounded-lg text-oase-tertiary">
                        <Plus size={24} />
                    </div>
                    <input
                        type="text"
                        placeholder="Wat moet er gebeuren?"
                        value={quickAddTitle}
                        onChange={(e) => setQuickAddTitle(e.target.value)}
                        className="flex-1 bg-transparent text-lg placeholder:text-stone-400 focus:outline-none text-oase-primary"
                        autoFocus
                    />
                    <div className="flex items-center gap-2 border-l border-border pl-4">
                        <select
                            value={quickAddPriority}
                            onChange={(e) => setQuickAddPriority(e.target.value as any)}
                            className="bg-transparent text-sm font-medium text-oase-secondary focus:outline-none cursor-pointer"
                        >
                            <option value="high">Urgent</option>
                            <option value="medium">Middel</option>
                            <option value="low">Laag</option>
                        </select>
                        <button
                            type="submit"
                            disabled={!quickAddTitle.trim()}
                            className="bg-oase-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-black transition-colors disabled:opacity-50"
                        >
                            Toevoegen
                        </button>
                    </div>
                </form>
            </div>

            {/* Controls & Metrics */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-sm text-oase-secondary">
                    <span className="font-semibold text-oase-primary">{tasks?.length || 0}</span> taken gevonden
                </div>
                <div className="flex items-center gap-3">
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="bg-white border border-border rounded-lg px-3 py-2 text-sm text-oase-secondary focus:ring-2 focus:ring-oase-clay/20 outline-none"
                    >
                        <option value="priority">Op Prioriteit</option>
                        <option value="date">Op Datum</option>
                    </select>
                </div>
            </div>

            {/* Task List */}
            <div className="flex-1 overflow-y-auto space-y-3">
                {isLoading ? (
                    <div className="text-center py-10 text-oase-tertiary">Laden...</div>
                ) : sortedTasks.length === 0 ? (
                    <div className="text-center py-20 bg-white/50 rounded-2xl border border-dashed border-border text-oase-secondary">
                        <CheckCircle2 className="mx-auto h-12 w-12 text-oase-sage mb-4 opacity-50" />
                        <h3 className="text-lg font-medium">Alles bijgewerkt!</h3>
                        <p className="text-sm text-oase-tertiary">Geen taken gevonden voor dit filter.</p>
                    </div>
                ) : (
                    sortedTasks.map((task) => (
                        <div
                            key={task.id}
                            className={cn(
                                "group flex items-start flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border transition-all duration-200",
                                task.isCompleted
                                    ? "bg-stone-50 border-border opacity-60"
                                    : "bg-white border-border shadow-sm hover:shadow-md hover:border-oase-clay/30"
                            )}
                        >
                            {/* Checkbox section */}
                            <button
                                onClick={() => toggleCompleteMutation.mutate({ id: task.id, isCompleted: !task.isCompleted })}
                                className={cn(
                                    "mt-1 sm:mt-0 flex-shrink-0 transition-colors",
                                    task.isCompleted ? "text-oase-sage" : "text-stone-300 hover:text-oase-sage"
                                )}
                            >
                                {task.isCompleted ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                            </button>

                            {/* Main Content */}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <h3 className={cn(
                                        "font-medium text-base truncate",
                                        task.isCompleted ? "text-oase-tertiary line-through" : "text-oase-primary"
                                    )}>
                                        {task.title}
                                    </h3>
                                    {task.project && (
                                        <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-600 border border-stone-200">
                                            {task.project.title}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-4 text-xs text-oase-secondary">
                                    {task.dueDate && (
                                        <span className={cn(
                                            "flex items-center gap-1",
                                            !task.isCompleted && isPast(new Date(task.dueDate)) && !isToday(new Date(task.dueDate)) ? "text-red-600 font-medium" : ""
                                        )}>
                                            <Calendar size={12} />
                                            {formatDate(task.dueDate)}
                                        </span>
                                    )}
                                    {task.project && (
                                        <span className="sm:hidden flex items-center gap-1">
                                            <Flag size={12} />
                                            {task.project.title}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Actions / Priority Label */}
                            <div className="flex items-center gap-2 self-start sm:self-center w-full sm:w-auto justify-between sm:justify-end">
                                <div className={cn(
                                    "px-2.5 py-1 rounded-full text-xs font-semibold border uppercase tracking-wider",
                                    getPriorityColor(task.priority)
                                )}>
                                    {task.priority === 'high' ? 'Hoog' : task.priority === 'medium' ? 'Middel' : 'Laag'}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
