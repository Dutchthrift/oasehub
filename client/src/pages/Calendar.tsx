import { useState, useCallback, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useLocation } from 'wouter'
import { Calendar as BigCalendar, dateFnsLocalizer, View } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay, startOfMonth, endOfMonth, addMonths, subMonths, getWeek, isSameMonth } from 'date-fns'
import { nl } from 'date-fns/locale'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Task } from '@/types'
import {
    ChevronLeft,
    ChevronRight,
    CalendarDays,
    Plus,
    X,
    CheckCircle2,
    Circle
} from 'lucide-react'
import 'react-big-calendar/lib/css/react-big-calendar.css'

// Setup date-fns localizer for Dutch
const locales = { nl }
const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
    getDay,
    locales,
})

// Custom week number component for left column
const WeekNumber = ({ date }: { date: Date }) => {
    const weekNumber = getWeek(date, { weekStartsOn: 1, firstWeekContainsDate: 4 })
    return (
        <div className="text-xs font-medium text-stone-400 bg-stone-50 px-2 py-1 rounded">
            W{weekNumber}
        </div>
    )
}

// Custom day cell styling to hide out-of-range days (only in month view)
const dayPropGetter = (date: Date, currentDate: Date, view: string) => {
    // Only apply fading for out-of-month days in month view
    if (view === 'month' && !isSameMonth(date, currentDate)) {
        return {
            style: {
                backgroundColor: '#f5f5f5',
                opacity: 0.3,
            }
        }
    }
    return {}
}

// Event type for calendar
interface CalendarEvent {
    id: number
    title: string
    start: Date
    end: Date
    resource: {
        type: 'project' | 'task' | 'appointment'
        status?: string
        projectId?: number
        clientId?: number
        clientName?: string
        taskId?: number
        priority?: string
        isCompleted?: boolean
        appointmentId?: number
        location?: string
    }
}

// Status color mapping
const getEventStyle = (event: CalendarEvent) => {
    const { type, status, isCompleted } = event.resource

    if (type === 'appointment') {
        return {
            style: {
                backgroundColor: '#9C27B0', // Purple for appointments
                borderColor: '#7B1FA2',
                color: '#ffffff',
            }
        }
    }

    if (type === 'task') {
        return {
            style: {
                backgroundColor: isCompleted ? '#E8F5E9' : '#E3F2FD',
                borderColor: isCompleted ? '#81C784' : '#2196F3',
                borderStyle: 'dotted',
                borderWidth: '2px',
                color: isCompleted ? '#4CAF50' : '#1565C0',
            }
        }
    }

    // Project status colors
    switch (status) {
        case 'confirmed':
            return {
                style: {
                    backgroundColor: '#4CAF50',
                    borderColor: '#388E3C',
                    color: '#ffffff',
                }
            }
        case 'draft':
            return {
                style: {
                    backgroundColor: '#FF9800',
                    borderColor: '#F57C00',
                    color: '#ffffff',
                }
            }
        case 'completed':
            return {
                style: {
                    backgroundColor: '#2E7D32',
                    borderColor: '#1B5E20',
                    borderStyle: 'dashed',
                    color: '#ffffff',
                    opacity: 0.7,
                }
            }
        case 'cancelled':
            return {
                style: {
                    backgroundColor: '#9E9E9E',
                    borderColor: '#757575',
                    color: '#ffffff',
                    opacity: 0.5,
                    textDecoration: 'line-through',
                }
            }
        default:
            return {
                style: {
                    backgroundColor: '#78909C',
                    borderColor: '#546E7A',
                    color: '#ffffff',
                }
            }
    }
}

export function Calendar() {
    const [, navigate] = useLocation()
    const queryClient = useQueryClient()
    const [currentDate, setCurrentDate] = useState(new Date())
    const [view, setView] = useState<View>('month')
    const [selectedTask, setSelectedTask] = useState<CalendarEvent | null>(null)
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number; date: Date } | null>(null)
    const [showAppointmentModal, setShowAppointmentModal] = useState(false)
    const [appointmentForm, setAppointmentForm] = useState({
        title: '',
        description: '',
        startTime: '',
        endTime: '',
        location: '',
        isAllDay: false,
    })
    const [showDatePicker, setShowDatePicker] = useState(false)
    const [datePickerMonth, setDatePickerMonth] = useState(new Date())
    const [editingAppointmentId, setEditingAppointmentId] = useState<number | null>(null)
    const [eventContextMenu, setEventContextMenu] = useState<{ x: number; y: number; event: CalendarEvent } | null>(null)

    // Calculate date range for API
    const dateRange = useMemo(() => {
        const start = startOfMonth(subMonths(currentDate, 1))
        const end = endOfMonth(addMonths(currentDate, 1))
        return { start, end }
    }, [currentDate])

    // Fetch projects for calendar
    const { data: projectEvents = [] } = useQuery<CalendarEvent[]>({
        queryKey: ['calendar-projects', dateRange.start.toISOString(), dateRange.end.toISOString()],
        queryFn: async () => {
            const data = await api.get(`/api/projects/calendar?start=${dateRange.start.toISOString()}&end=${dateRange.end.toISOString()}`)
            return data.map((e: any) => ({
                ...e,
                start: new Date(e.start),
                end: new Date(e.end),
            }))
        },
    })

    // Fetch tasks with due dates
    const { data: tasks = [] } = useQuery<Task[]>({
        queryKey: ['calendar-tasks'],
        queryFn: () => api.get('/api/tasks'),
    })

    // Fetch appointments
    const { data: appointmentsData = [] } = useQuery<any[]>({
        queryKey: ['calendar-appointments', dateRange.start.toISOString(), dateRange.end.toISOString()],
        queryFn: () => api.get(`/api/appointments?start=${dateRange.start.toISOString()}&end=${dateRange.end.toISOString()}`),
    })

    // Create appointment mutation
    const createAppointmentMutation = useMutation({
        mutationFn: (data: typeof appointmentForm) =>
            editingAppointmentId
                ? api.patch(`/api/appointments/${editingAppointmentId}`, data)
                : api.post('/api/appointments', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['calendar-appointments'] })
            setShowAppointmentModal(false)
            setEditingAppointmentId(null)
            setAppointmentForm({ title: '', description: '', startTime: '', endTime: '', location: '', isAllDay: false })
        },
    })

    // Map tasks to calendar events
    const taskEvents: CalendarEvent[] = useMemo(() => {
        return tasks
            .filter(t => t.dueDate)
            .map(t => {
                const dueDate = new Date(t.dueDate!)
                return {
                    id: t.id,
                    title: t.title,
                    start: dueDate,
                    end: new Date(dueDate.getTime() + 60 * 60 * 1000), // 1 hour duration
                    resource: {
                        type: 'task' as const,
                        taskId: t.id,
                        priority: t.priority,
                        isCompleted: t.isCompleted,
                    }
                }
            })
    }, [tasks])

    // Map appointments to calendar events
    const appointmentEvents: CalendarEvent[] = useMemo(() => {
        return appointmentsData.map((a: any) => ({
            id: a.id,
            title: a.title,
            start: new Date(a.startTime),
            end: new Date(a.endTime),
            resource: {
                type: 'appointment' as const,
                appointmentId: a.id,
                location: a.location,
            }
        }))
    }, [appointmentsData])

    // Combine all events
    const allEvents = useMemo(() => [...projectEvents, ...taskEvents, ...appointmentEvents], [projectEvents, taskEvents, appointmentEvents])

    // Toggle task completion
    const toggleTaskMutation = useMutation({
        mutationFn: ({ id, isCompleted }: { id: number; isCompleted: boolean }) =>
            api.patch(`/api/tasks/${id}`, { isCompleted }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['calendar-tasks'] })
            setSelectedTask(null)
        },
    })

    // Delete appointment mutation
    const deleteAppointmentMutation = useMutation({
        mutationFn: (id: number) => api.delete(`/api/appointments/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['calendar-appointments'] })
            setSelectedTask(null)
        },
    })

    // Handle event click
    const handleSelectEvent = useCallback((event: CalendarEvent) => {
        if (event.resource.type === 'project') {
            navigate(`/projects/${event.resource.projectId}`)
        } else {
            // Both tasks and appointments use setSelectedTask to show detail modal
            setSelectedTask(event)
        }
    }, [navigate])

    // Navigation handlers - view aware
    const handleNavigate = useCallback((action: 'PREV' | 'NEXT' | 'TODAY') => {
        if (action === 'TODAY') {
            setCurrentDate(new Date())
        } else if (action === 'PREV') {
            setCurrentDate(prev => {
                if (view === 'month') return subMonths(prev, 1)
                if (view === 'week') return new Date(prev.getTime() - 7 * 24 * 60 * 60 * 1000)
                return new Date(prev.getTime() - 24 * 60 * 60 * 1000) // day
            })
        } else {
            setCurrentDate(prev => {
                if (view === 'month') return addMonths(prev, 1)
                if (view === 'week') return new Date(prev.getTime() + 7 * 24 * 60 * 60 * 1000)
                return new Date(prev.getTime() + 24 * 60 * 60 * 1000) // day
            })
        }
    }, [view])

    return (
        <div className="h-full flex flex-col p-4 lg:p-8">
            {/* Header */}
            <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-oase-primary flex items-center gap-3">
                        <CalendarDays className="h-8 w-8 text-oase-clay" />
                        Agenda
                    </h1>
                    <p className="text-oase-secondary mt-1">
                        Overzicht van projecten en taken
                    </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => navigate('/projects?new=true')}
                        className="flex items-center gap-2 px-4 py-2 bg-oase-primary text-white rounded-lg hover:bg-black transition-colors"
                    >
                        <Plus size={18} />
                        Project
                    </button>
                    <button
                        onClick={() => navigate('/tasks')}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    >
                        <Plus size={18} />
                        Taak
                    </button>
                </div>
            </div>

            {/* Custom Toolbar */}
            <div className="bg-white rounded-xl shadow-sm border border-border p-4 mb-4 flex flex-wrap items-center justify-between gap-4">
                {/* Navigation */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => handleNavigate('PREV')}
                        className="p-2 hover:bg-stone-100 rounded-lg transition-colors"
                    >
                        <ChevronLeft size={20} />
                    </button>
                    <button
                        onClick={() => handleNavigate('TODAY')}
                        className="px-3 py-1.5 text-sm font-medium bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors"
                    >
                        Vandaag
                    </button>
                    <button
                        onClick={() => handleNavigate('NEXT')}
                        className="p-2 hover:bg-stone-100 rounded-lg transition-colors"
                    >
                        <ChevronRight size={20} />
                    </button>
                    <h2 className="text-lg font-semibold text-oase-primary ml-4">
                        {view === 'month' && format(currentDate, 'MMMM yyyy', { locale: nl })}
                        {view === 'week' && `Week ${getWeek(currentDate, { weekStartsOn: 1, firstWeekContainsDate: 4 })}, ${format(currentDate, 'yyyy')}`}
                        {view === 'day' && format(currentDate, 'EEEE d MMMM yyyy', { locale: nl })}
                    </h2>
                </div>

                {/* View Toggle */}
                <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-lg">
                    {(['month', 'week', 'day'] as View[]).map((v) => (
                        <button
                            key={v}
                            onClick={() => setView(v)}
                            className={cn(
                                "px-3 py-1.5 text-sm font-medium rounded-md transition-all",
                                view === v
                                    ? "bg-white shadow-sm text-oase-primary"
                                    : "text-oase-secondary hover:text-oase-primary"
                            )}
                        >
                            {v === 'month' ? 'Maand' : v === 'week' ? 'Week' : 'Dag'}
                        </button>
                    ))}
                </div>

                {/* Legend */}
                <div className="hidden lg:flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded bg-[#4CAF50]" />
                        <span className="text-oase-secondary">Bevestigd</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded bg-[#FF9800]" />
                        <span className="text-oase-secondary">Concept</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded border-2 border-dotted border-[#2196F3]" />
                        <span className="text-oase-secondary">Taak</span>
                    </div>
                </div>
            </div>

            {/* Calendar */}
            <div
                className="flex-1 bg-white rounded-xl shadow-sm border border-border p-4 min-h-[500px] relative"
                onContextMenu={(e) => {
                    e.preventDefault()
                    setContextMenu({ x: e.clientX, y: e.clientY, date: currentDate })
                }}
            >
                <BigCalendar
                    localizer={localizer}
                    events={allEvents}
                    startAccessor="start"
                    endAccessor="end"
                    date={currentDate}
                    view={view}
                    onNavigate={setCurrentDate}
                    onView={setView}
                    onSelectEvent={handleSelectEvent}
                    onSelectSlot={(slotInfo) => {
                        setCurrentDate(slotInfo.start)
                        if (view === 'month') setView('day')
                    }}
                    onDrillDown={(date) => {
                        setCurrentDate(date)
                        setView('day')
                    }}
                    selectable
                    eventPropGetter={getEventStyle}
                    dayPropGetter={(date) => dayPropGetter(date, currentDate, view)}
                    toolbar={false}
                    culture="nl"
                    formats={{
                        weekdayFormat: (date, culture, localizer) =>
                            localizer ? localizer.format(date, 'EEEE', culture) : format(date, 'EEEE', { locale: nl }),
                        dayFormat: (date, culture, localizer) =>
                            localizer ? localizer.format(date, 'd', culture) : format(date, 'd'),
                        monthHeaderFormat: (date, culture, localizer) =>
                            localizer ? localizer.format(date, 'MMMM yyyy', culture) : format(date, 'MMMM yyyy', { locale: nl }),
                    }}
                    components={{
                        month: {
                            dateHeader: ({ date, label }) => {
                                const isFirstDayOfWeek = getDay(date) === 1 // Monday
                                const weekNum = getWeek(date, { weekStartsOn: 1, firstWeekContainsDate: 4 })
                                const isCurrentMonth = isSameMonth(date, currentDate)
                                return (
                                    <div className={cn(
                                        "flex items-center gap-1",
                                        !isCurrentMonth && "opacity-30"
                                    )}>
                                        {isFirstDayOfWeek && (
                                            <span className="text-[10px] font-medium text-stone-400 mr-1">
                                                W{weekNum}
                                            </span>
                                        )}
                                        <span className={cn(
                                            "text-sm",
                                            !isCurrentMonth ? "text-stone-300" : "text-stone-700"
                                        )}>
                                            {label}
                                        </span>
                                    </div>
                                )
                            }
                        }
                    }}
                    messages={{
                        today: 'Vandaag',
                        previous: 'Vorige',
                        next: 'Volgende',
                        month: 'Maand',
                        week: 'Week',
                        day: 'Dag',
                        agenda: 'Agenda',
                        noEventsInRange: 'Geen evenementen in deze periode',
                    }}
                    style={{ height: '100%' }}
                />
            </div>

            {/* Context Menu with Overlay */}
            {contextMenu && (
                <>
                    {/* Invisible overlay to catch clicks outside */}
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setContextMenu(null)}
                    />
                    <div
                        className="fixed bg-white rounded-xl shadow-2xl border border-border py-2 z-50 min-w-[180px]"
                        style={{ left: contextMenu.x, top: contextMenu.y }}
                    >
                        <button
                            onClick={() => { navigate('/projects?new=true'); setContextMenu(null) }}
                            className="w-full px-4 py-2.5 text-left text-sm hover:bg-stone-50 flex items-center gap-3"
                        >
                            <div className="w-2 h-2 rounded-full bg-green-500" />
                            Nieuw Project
                        </button>
                        <button
                            onClick={() => { navigate('/tasks'); setContextMenu(null) }}
                            className="w-full px-4 py-2.5 text-left text-sm hover:bg-stone-50 flex items-center gap-3"
                        >
                            <div className="w-2 h-2 rounded-full bg-blue-500" />
                            Nieuwe Taak
                        </button>
                        <button
                            onClick={() => { setShowAppointmentModal(true); setContextMenu(null) }}
                            className="w-full px-4 py-2.5 text-left text-sm hover:bg-stone-50 flex items-center gap-3"
                        >
                            <div className="w-2 h-2 rounded-full bg-purple-500" />
                            Nieuwe Afspraak
                        </button>
                    </div>
                </>
            )}

            {/* Appointment Creation/Edit Modal */}
            {showAppointmentModal && (
                <div
                    className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 p-4 pt-16 overflow-y-auto"
                    onClick={() => {
                        setShowAppointmentModal(false)
                        setEditingAppointmentId(null)
                        setAppointmentForm({ title: '', description: '', startTime: '', endTime: '', location: '', isAllDay: false })
                    }}
                >
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 mb-8" onClick={e => e.stopPropagation()}>
                        <div className="flex items-start justify-between mb-4">
                            <h3 className="text-xl font-semibold text-oase-primary">
                                {editingAppointmentId ? 'Afspraak Wijzigen' : 'Nieuwe Afspraak'}
                            </h3>
                            <button
                                onClick={() => {
                                    setShowAppointmentModal(false)
                                    setEditingAppointmentId(null)
                                    setAppointmentForm({ title: '', description: '', startTime: '', endTime: '', location: '', isAllDay: false })
                                }}
                                className="p-1 hover:bg-stone-100 rounded-full transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-oase-secondary mb-1">
                                    Titel *
                                </label>
                                <input
                                    type="text"
                                    value={appointmentForm.title}
                                    onChange={(e) => setAppointmentForm(f => ({ ...f, title: e.target.value }))}
                                    className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    placeholder="Bijv. Klantoverleg"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-oase-secondary mb-2">
                                    Datum
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setShowDatePicker(!showDatePicker)}
                                    className="w-full px-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-center text-lg font-medium bg-white hover:bg-stone-50 transition-colors"
                                >
                                    {appointmentForm.startTime.split('T')[0]
                                        ? format(new Date(appointmentForm.startTime.split('T')[0]), 'EEEE d MMMM yyyy', { locale: nl })
                                        : 'Selecteer datum'}
                                </button>

                                {/* Mini Calendar */}
                                {showDatePicker && (
                                    <div className="mt-2 p-4 border border-border rounded-xl bg-white shadow-lg">
                                        {/* Month Navigation */}
                                        <div className="flex items-center justify-between mb-4">
                                            <button
                                                type="button"
                                                onClick={() => setDatePickerMonth(prev => subMonths(prev, 1))}
                                                className="p-2 hover:bg-stone-100 rounded-lg"
                                            >
                                                <ChevronLeft size={20} />
                                            </button>
                                            <span className="font-semibold text-oase-primary">
                                                {format(datePickerMonth, 'MMMM yyyy', { locale: nl })}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setDatePickerMonth(prev => addMonths(prev, 1))}
                                                className="p-2 hover:bg-stone-100 rounded-lg"
                                            >
                                                <ChevronRight size={20} />
                                            </button>
                                        </div>

                                        {/* Weekday Headers */}
                                        <div className="grid grid-cols-7 gap-1 mb-2">
                                            {['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].map(day => (
                                                <div key={day} className="text-xs text-center text-stone-400 font-medium py-1">
                                                    {day}
                                                </div>
                                            ))}
                                        </div>

                                        {/* Days Grid */}
                                        <div className="grid grid-cols-7 gap-1">
                                            {(() => {
                                                const monthStart = startOfMonth(datePickerMonth)
                                                const monthEnd = endOfMonth(datePickerMonth)
                                                const startDay = (getDay(monthStart) + 6) % 7 // Monday = 0
                                                const daysInMonth = monthEnd.getDate()
                                                const days = []

                                                // Empty cells
                                                for (let i = 0; i < startDay; i++) {
                                                    days.push(<div key={`empty-${i}`} className="h-10" />)
                                                }

                                                // Day cells
                                                for (let day = 1; day <= daysInMonth; day++) {
                                                    const date = new Date(datePickerMonth.getFullYear(), datePickerMonth.getMonth(), day)
                                                    const dateStr = format(date, 'yyyy-MM-dd')
                                                    const isSelected = appointmentForm.startTime.split('T')[0] === dateStr
                                                    const isToday = format(new Date(), 'yyyy-MM-dd') === dateStr

                                                    days.push(
                                                        <button
                                                            key={day}
                                                            type="button"
                                                            onClick={() => {
                                                                const startTime = appointmentForm.startTime.split('T')[1] || '09:00'
                                                                const endTime = appointmentForm.endTime.split('T')[1] || '10:00'
                                                                setAppointmentForm(f => ({
                                                                    ...f,
                                                                    startTime: `${dateStr}T${startTime}`,
                                                                    endTime: `${dateStr}T${endTime}`,
                                                                }))
                                                                setShowDatePicker(false)
                                                            }}
                                                            className={cn(
                                                                "h-10 w-full rounded-lg text-sm font-medium transition-all",
                                                                isSelected
                                                                    ? "bg-purple-600 text-white"
                                                                    : isToday
                                                                        ? "bg-purple-100 text-purple-700 hover:bg-purple-200"
                                                                        : "hover:bg-stone-100 text-stone-700"
                                                            )}
                                                        >
                                                            {day}
                                                        </button>
                                                    )
                                                }

                                                return days
                                            })()}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Simple Time Selection */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-oase-secondary mb-2">
                                        Start
                                    </label>
                                    <select
                                        value={appointmentForm.startTime.split('T')[1] || '09:00'}
                                        onChange={(e) => {
                                            const date = appointmentForm.startTime.split('T')[0] || format(new Date(), 'yyyy-MM-dd')
                                            setAppointmentForm(f => ({ ...f, startTime: `${date}T${e.target.value}` }))
                                        }}
                                        className="w-full px-4 py-3 border border-border rounded-xl text-lg font-medium bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    >
                                        {['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
                                            '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
                                            '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00'].map(t => (
                                                <option key={t} value={t}>{t}</option>
                                            ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-oase-secondary mb-2">
                                        Einde
                                    </label>
                                    <select
                                        value={appointmentForm.endTime.split('T')[1] || '10:00'}
                                        onChange={(e) => {
                                            const date = appointmentForm.endTime.split('T')[0] || format(new Date(), 'yyyy-MM-dd')
                                            setAppointmentForm(f => ({ ...f, endTime: `${date}T${e.target.value}` }))
                                        }}
                                        className="w-full px-4 py-3 border border-border rounded-xl text-lg font-medium bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    >
                                        {['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
                                            '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
                                            '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00'].map(t => (
                                                <option key={t} value={t}>{t}</option>
                                            ))}
                                    </select>
                                </div>
                            </div>

                            {/* Quick Duration Buttons */}
                            <div className="flex gap-2">
                                {[
                                    { label: '30 min', mins: 30 },
                                    { label: '1 uur', mins: 60 },
                                    { label: '2 uur', mins: 120 },
                                ].map(preset => (
                                    <button
                                        key={preset.label}
                                        type="button"
                                        onClick={() => {
                                            const date = appointmentForm.startTime.split('T')[0] || format(new Date(), 'yyyy-MM-dd')
                                            const [h, m] = (appointmentForm.startTime.split('T')[1] || '09:00').split(':').map(Number)
                                            const totalMins = h * 60 + m + preset.mins
                                            const endH = Math.floor(totalMins / 60)
                                            const endM = totalMins % 60
                                            setAppointmentForm(f => ({
                                                ...f,
                                                endTime: `${date}T${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`
                                            }))
                                        }}
                                        className="flex-1 py-2 text-sm font-medium bg-stone-100 hover:bg-purple-100 hover:text-purple-700 rounded-lg transition-colors"
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-oase-secondary mb-1">
                                    Locatie
                                </label>
                                <input
                                    type="text"
                                    value={appointmentForm.location}
                                    onChange={(e) => setAppointmentForm(f => ({ ...f, location: e.target.value }))}
                                    className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    placeholder="Bijv. Kantoor, Online, etc."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-oase-secondary mb-1">
                                    Omschrijving
                                </label>
                                <textarea
                                    value={appointmentForm.description}
                                    onChange={(e) => setAppointmentForm(f => ({ ...f, description: e.target.value }))}
                                    rows={3}
                                    className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                                    placeholder="Optionele notities..."
                                />
                            </div>

                            <button
                                onClick={() => createAppointmentMutation.mutate(appointmentForm)}
                                disabled={!appointmentForm.title || !appointmentForm.startTime || !appointmentForm.endTime || createAppointmentMutation.isPending}
                                className="w-full py-3 bg-purple-600 text-white rounded-xl font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {createAppointmentMutation.isPending ? 'Opslaan...' : (editingAppointmentId ? 'Afspraak Opslaan' : 'Afspraak Aanmaken')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Event Detail Modal - Tasks and Appointments */}
            {selectedTask && (
                <div
                    className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                    onClick={() => setSelectedTask(null)}
                >
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <div className={cn(
                                    "w-3 h-3 rounded-full",
                                    selectedTask.resource.type === 'appointment' ? "bg-purple-500" :
                                        selectedTask.resource.isCompleted ? "bg-green-500" : "bg-blue-500"
                                )} />
                                <h3 className="text-xl font-semibold text-oase-primary">
                                    {selectedTask.title}
                                </h3>
                            </div>
                            <button
                                onClick={() => setSelectedTask(null)}
                                className="p-1 hover:bg-stone-100 rounded-full transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-3 text-sm text-oase-secondary mb-6">
                            {/* Date/Time */}
                            <p>
                                <strong>Datum:</strong>{' '}
                                {format(selectedTask.start, 'EEEE d MMMM yyyy', { locale: nl })}
                            </p>
                            <p>
                                <strong>Tijd:</strong>{' '}
                                {format(selectedTask.start, 'HH:mm', { locale: nl })} - {format(selectedTask.end, 'HH:mm', { locale: nl })}
                            </p>

                            {/* Appointment specific: Location */}
                            {selectedTask.resource.type === 'appointment' && selectedTask.resource.location && (
                                <p>
                                    <strong>Locatie:</strong>{' '}
                                    {selectedTask.resource.location}
                                </p>
                            )}

                            {/* Task specific: Priority */}
                            {selectedTask.resource.type === 'task' && selectedTask.resource.priority && (
                                <p>
                                    <strong>Prioriteit:</strong>{' '}
                                    <span className={cn(
                                        "px-2 py-0.5 rounded-full text-xs font-medium",
                                        selectedTask.resource.priority === 'high' ? 'bg-red-100 text-red-700' :
                                            selectedTask.resource.priority === 'medium' ? 'bg-orange-100 text-orange-700' :
                                                'bg-blue-100 text-blue-700'
                                    )}>
                                        {selectedTask.resource.priority === 'high' ? 'Hoog' :
                                            selectedTask.resource.priority === 'medium' ? 'Middel' : 'Laag'}
                                    </span>
                                </p>
                            )}
                        </div>

                        {/* Actions based on type */}
                        <div className="space-y-2">
                            {selectedTask.resource.type === 'task' && (
                                <button
                                    onClick={() => selectedTask.resource.taskId && toggleTaskMutation.mutate({
                                        id: selectedTask.resource.taskId,
                                        isCompleted: !selectedTask.resource.isCompleted
                                    })}
                                    className={cn(
                                        "w-full flex items-center justify-center gap-2 py-3 rounded-xl font-medium transition-colors",
                                        selectedTask.resource.isCompleted
                                            ? "bg-stone-100 text-stone-600 hover:bg-stone-200"
                                            : "bg-green-500 text-white hover:bg-green-600"
                                    )}
                                >
                                    {selectedTask.resource.isCompleted ? (
                                        <>
                                            <Circle size={20} />
                                            Markeer als onvoltooid
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 size={20} />
                                            Markeer als voltooid
                                        </>
                                    )}
                                </button>
                            )}

                            {selectedTask.resource.type === 'appointment' && (
                                <>
                                    <button
                                        onClick={() => {
                                            // Open edit modal with pre-filled data
                                            if (selectedTask.resource.appointmentId) {
                                                setEditingAppointmentId(selectedTask.resource.appointmentId)
                                                setAppointmentForm({
                                                    title: selectedTask.title,
                                                    description: '',
                                                    startTime: format(selectedTask.start, "yyyy-MM-dd'T'HH:mm"),
                                                    endTime: format(selectedTask.end, "yyyy-MM-dd'T'HH:mm"),
                                                    location: selectedTask.resource.location || '',
                                                    isAllDay: false,
                                                })
                                                setSelectedTask(null)
                                                setShowAppointmentModal(true)
                                            }
                                        }}
                                        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-medium bg-purple-500 text-white hover:bg-purple-600 transition-colors"
                                    >
                                        Afspraak Wijzigen
                                    </button>
                                    <button
                                        onClick={() => {
                                            if (selectedTask.resource.appointmentId && confirm('Weet je zeker dat je deze afspraak wilt verwijderen?')) {
                                                deleteAppointmentMutation.mutate(selectedTask.resource.appointmentId)
                                            }
                                        }}
                                        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-medium bg-red-500 text-white hover:bg-red-600 transition-colors"
                                    >
                                        Afspraak Verwijderen
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
