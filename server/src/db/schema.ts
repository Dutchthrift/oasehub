import {
    pgTable,
    serial,
    varchar,
    text,
    integer,
    decimal,
    timestamp,
    boolean,
    pgEnum,
    index,
} from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

// ============ ENUMS ============

export const taskPriorityEnum = pgEnum('task_priority', ['high', 'medium', 'low'])

export const inventoryCategoryEnum = pgEnum('inventory_category', [
    'furniture',
    'decor',
    'lighting',
    'textiles',
])

export const clientTypeEnum = pgEnum('client_type', [
    'wedding',
    'corporate',
    'interior',
])

export const projectStatusEnum = pgEnum('project_status', [
    'draft',
    'confirmed',
    'completed',
    'cancelled',
])

export const messagePlatformEnum = pgEnum('message_platform', [
    'whatsapp',
    'instagram',
    'email',
])

export const messageDirectionEnum = pgEnum('message_direction', [
    'inbound',
    'outbound',
])

// ============ TABLES ============

// Users table for authentication
export const users = pgTable('users', {
    id: serial('id').primaryKey(),
    username: varchar('username', { length: 100 }).notNull().unique(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Inventory - physical items available for rent/styling
export const inventory = pgTable('inventory', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    category: inventoryCategoryEnum('category').notNull(),
    totalQuantity: integer('total_quantity').notNull().default(1),
    replacementPrice: decimal('replacement_price', { precision: 10, scale: 2 }),
    rentalPrice: decimal('rental_price', { precision: 10, scale: 2 }),
    imageUrl: text('image_url'),
    locationInWarehouse: varchar('location_in_warehouse', { length: 100 }),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Clients - CRM
export const clients = pgTable('clients', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }),
    phone: varchar('phone', { length: 50 }),
    type: clientTypeEnum('type').notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Projects - events/jobs
export const projects = pgTable('projects', {
    id: serial('id').primaryKey(),
    clientId: integer('client_id').references(() => clients.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 255 }).notNull(),
    status: projectStatusEnum('status').notNull().default('draft'),
    eventDateStart: timestamp('event_date_start'),
    eventDateEnd: timestamp('event_date_end'),
    setupTime: timestamp('setup_time'),
    pickupTime: timestamp('pickup_time'),
    locationAddress: text('location_address'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
    eventStartIdx: index('idx_projects_event_start').on(table.eventDateStart),
    eventEndIdx: index('idx_projects_event_end').on(table.eventDateEnd),
    statusIdx: index('idx_projects_status').on(table.status),
}))

// ProjectItems - many-to-many: projects <-> inventory
export const projectItems = pgTable('project_items', {
    id: serial('id').primaryKey(),
    projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
    inventoryId: integer('inventory_id').notNull().references(() => inventory.id, { onDelete: 'cascade' }),
    quantityBooked: integer('quantity_booked').notNull().default(1),
    manualOverridePrice: decimal('manual_override_price', { precision: 10, scale: 2 }),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
    projectIdx: index('idx_project_items_project').on(table.projectId),
    inventoryIdx: index('idx_project_items_inventory').on(table.inventoryId),
}))

// UnifiedMessages - communication log
export const unifiedMessages = pgTable('unified_messages', {
    id: serial('id').primaryKey(),
    clientId: integer('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
    platform: messagePlatformEnum('platform').notNull(),
    content: text('content').notNull(),
    direction: messageDirectionEnum('direction').notNull(),
    timestamp: timestamp('timestamp').defaultNow().notNull(),
    metadata: text('metadata'), // JSON string for extra platform-specific data
}, (table) => ({
    clientIdx: index('idx_messages_client').on(table.clientId),
    timestampIdx: index('idx_messages_timestamp').on(table.timestamp),
}))

// Tasks - To-Do list
export const tasks = pgTable('tasks', {
    id: serial('id').primaryKey(),
    projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    isCompleted: boolean('is_completed').default(false).notNull(),
    priority: taskPriorityEnum('priority').default('medium').notNull(),
    dueDate: timestamp('due_date'),
    parentTaskId: integer('parent_task_id'), // Self-reference added in relations if needed, or simple FK
    completedAt: timestamp('completed_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
    projectIdx: index('idx_tasks_project').on(table.projectId),
    statusIdx: index('idx_tasks_status').on(table.isCompleted),
    priorityIdx: index('idx_tasks_priority').on(table.priority),
}))

// ============ RELATIONS ============

export const usersRelations = relations(users, () => ({}))

export const inventoryRelations = relations(inventory, ({ many }) => ({
    projectItems: many(projectItems),
}))

export const clientsRelations = relations(clients, ({ many }) => ({
    projects: many(projects),
    messages: many(unifiedMessages),
}))

export const projectsRelations = relations(projects, ({ one, many }) => ({
    client: one(clients, {
        fields: [projects.clientId],
        references: [clients.id],
    }),
    items: many(projectItems),
}))

export const projectItemsRelations = relations(projectItems, ({ one }) => ({
    project: one(projects, {
        fields: [projectItems.projectId],
        references: [projects.id],
    }),
    inventory: one(inventory, {
        fields: [projectItems.inventoryId],
        references: [inventory.id],
    }),
}))

export const unifiedMessagesRelations = relations(unifiedMessages, ({ one }) => ({
    client: one(clients, {
        fields: [unifiedMessages.clientId],
        references: [clients.id],
    }),
}))

export const tasksRelations = relations(tasks, ({ one }) => ({
    project: one(projects, {
        fields: [tasks.projectId],
        references: [projects.id],
    }),
}))

// Appointments - Calendar appointments (meetings, calls, etc.)
export const appointments = pgTable('appointments', {
    id: serial('id').primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    startTime: timestamp('start_time').notNull(),
    endTime: timestamp('end_time').notNull(),
    location: varchar('location', { length: 255 }),
    clientId: integer('client_id').references(() => clients.id, { onDelete: 'set null' }),
    isAllDay: boolean('is_all_day').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
    index('appointment_start_idx').on(table.startTime),
])

export const appointmentsRelations = relations(appointments, ({ one }) => ({
    client: one(clients, {
        fields: [appointments.clientId],
        references: [clients.id],
    }),
}))

// ============ TYPES ============

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export type InventoryItem = typeof inventory.$inferSelect
export type NewInventoryItem = typeof inventory.$inferInsert

export type Client = typeof clients.$inferSelect
export type NewClient = typeof clients.$inferInsert

export type Project = typeof projects.$inferSelect
export type NewProject = typeof projects.$inferInsert

export type ProjectItem = typeof projectItems.$inferSelect
export type NewProjectItem = typeof projectItems.$inferInsert

export type UnifiedMessage = typeof unifiedMessages.$inferSelect
export type NewUnifiedMessage = typeof unifiedMessages.$inferInsert

export type Task = typeof tasks.$inferSelect
export type NewTask = typeof tasks.$inferInsert

export type Appointment = typeof appointments.$inferSelect
export type NewAppointment = typeof appointments.$inferInsert

