const { z } = require('zod');

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD');
const monthStr = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use the format YYYY-MM');
const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');
const email = z.string().trim().toLowerCase().email('Enter a valid email');
const text = (max) => z.string().trim().max(max);

const STATUSES = ['Todo', 'In Progress', 'Blocked', 'Done'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const RECURRENCES = ['none', 'daily', 'weekly', 'monthly'];

const login = z.object({ email, password: z.string().min(1, 'Password is required') });

const staffCreate = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80),
  email,
  password: z.string().min(8, 'Use at least 8 characters').max(72),
});

const staffUpdate = z
  .object({
    name: z.string().trim().min(2).max(80),
    email,
    password: z.string().min(8, 'Use at least 8 characters').max(72),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

const staffStatus = z.object({ isActive: z.boolean(), reassignTo: objectId.optional() });
const staffReassign = z.object({ toStaffId: objectId, taskIds: z.array(objectId).max(500).optional() });

const taskCreate = z.object({
  title: z.string().trim().min(2, 'Title is too short').max(140),
  description: text(2000).default(''),
  assignedTo: objectId,
  dueDate: dateStr,
  priority: z.enum(PRIORITIES).default('Medium'),
  recurrence: z.enum(RECURRENCES).default('none'),
});

const taskUpdate = z
  .object({
    title: z.string().trim().min(2).max(140),
    description: text(2000),
    assignedTo: objectId,
    dueDate: dateStr,
    priority: z.enum(PRIORITIES),
    recurrence: z.enum(RECURRENCES),
    status: z.enum(STATUSES),
    blockedReason: text(300),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update')
  .refine((v) => v.status !== 'Blocked' || !!v.blockedReason, {
    message: 'Add a reason when marking a task as blocked',
    path: ['blockedReason'],
  });

const taskStatus = z
  .object({ status: z.enum(STATUSES), blockedReason: text(300).optional() })
  .refine((v) => v.status !== 'Blocked' || !!v.blockedReason, {
    message: 'Add a reason when marking a task as blocked',
    path: ['blockedReason'],
  });

const taskQuery = z.object({
  search: text(100).optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  assignedTo: objectId.optional(),
  overdue: z.enum(['true', 'false']).optional(),
  sort: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

const checkOutNotes = z
  .array(
    z.object({
      taskId: objectId,
      reason: text(300).default(''),
      nextStep: text(300).default(''),
    })
  )
  .max(200);

const hoursQuery = z.object({ userId: objectId.optional(), month: monthStr.optional() });

const pointCreate = z.object({
  staffId: objectId,
  points: z.number().int('Points must be a whole number').refine((n) => n !== 0, 'Points cannot be zero').refine((n) => Math.abs(n) <= 100, 'Use between -100 and 100'),
  reason: z.string().trim().min(3, 'Add a reason').max(500),
  date: dateStr.optional(),
  taskId: objectId.optional(),
  correctionOf: objectId.optional(),
});

const pointQuery = z.object({ staffId: objectId.optional() });
const reviewQuery = z.object({ staffId: objectId, date: dateStr.optional() });
const pointResponse = z.object({ message: z.string().trim().min(1, 'Write a response').max(500) });

module.exports = {
  login, staffCreate, staffUpdate, staffStatus, staffReassign,
  taskCreate, taskUpdate, taskStatus, taskQuery,
  checkOutNotes, hoursQuery, pointCreate, pointQuery, reviewQuery, pointResponse,
};
