// Shared types between client and server

export type InventoryCategory = 'furniture' | 'decor' | 'lighting' | 'textiles'
export type ClientType = 'wedding' | 'corporate' | 'interior'
export type ProjectStatus = 'draft' | 'confirmed' | 'completed' | 'cancelled'
export type MessagePlatform = 'whatsapp' | 'instagram' | 'email'
export type MessageDirection = 'inbound' | 'outbound'
export type TaskPriority = 'high' | 'medium' | 'low'

export interface User {
    id: number
    username: string
    email: string
}

export interface InventoryItem {
    id: number
    name: string
    category: InventoryCategory
    totalQuantity: number
    replacementPrice: string | null
    rentalPrice: string | null
    imageUrl: string | null
    locationInWarehouse: string | null
    notes: string | null
    createdAt: Date
    updatedAt: Date
}

export interface Client {
    id: number
    name: string
    email: string | null
    phone: string | null
    type: ClientType
    notes: string | null
    createdAt: Date
    updatedAt: Date
}

export interface Project {
    id: number
    clientId: number | null
    title: string
    status: ProjectStatus
    eventDateStart: Date | null
    eventDateEnd: Date | null
    setupTime: Date | null
    pickupTime: Date | null
    locationAddress: string | null
    notes: string | null
    createdAt: Date
    updatedAt: Date
    client?: Client | null
    items?: ProjectItem[]
}

export interface ProjectItem {
    id: number
    projectId: number
    inventoryId: number
    quantityBooked: number
    manualOverridePrice: string | null
    notes: string | null
    createdAt: Date
    inventory?: InventoryItem
}

export interface UnifiedMessage {
    id: number
    clientId: number
    platform: MessagePlatform
    content: string
    direction: MessageDirection
    timestamp: Date
    metadata: string | null
}

export interface Task {
    id: number
    projectId?: number | null
    title: string
    description?: string | null
    isCompleted: boolean
    priority: TaskPriority
    dueDate?: string | null
    completedAt?: string | null
    createdAt: string
    updatedAt: string
    project?: Project | null
}

export interface CalendarEvent {
    id: number
    title: string
    start: Date | null
    end: Date | null
    status: ProjectStatus
    clientName?: string | null
}

export interface AvailabilityResult {
    inventoryId: number
    total: number
    booked: number
    available: number
    dateRange: {
        start: string
        end: string
    }
}

export interface DashboardStats {
    totalInventory: number
    totalClients: number
    activeProjects: number
    draftProjects: number
}

// Form data types
export interface CreateInventoryData {
    name: string
    category: InventoryCategory
    totalQuantity?: number
    replacementPrice?: string
    rentalPrice?: string
    imageUrl?: string
    locationInWarehouse?: string
    notes?: string
}

export interface CreateClientData {
    name: string
    type: ClientType
    email?: string
    phone?: string
    notes?: string
}

export interface CreateProjectData {
    title: string
    clientId?: number
    status?: ProjectStatus
    eventDateStart?: string
    eventDateEnd?: string
    setupTime?: string
    pickupTime?: string
    locationAddress?: string
    notes?: string
}

export interface AddProjectItemData {
    inventoryId: number
    quantityBooked: number
    manualOverridePrice?: string
    notes?: string
}

export interface Appointment {
    id: number
    title: string
    description?: string | null
    startTime: string
    endTime: string
    location?: string | null
    clientId?: number | null
    isAllDay: boolean
    createdAt: string
    updatedAt: string
    client?: Client | null
}

