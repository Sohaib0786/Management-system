import { AlertTriangle, CalendarClock, Repeat, RotateCw } from 'lucide-react';
import { Badge } from './ui.jsx';
import { fmtDate } from '../utils/format.js';

const STATUS_TONE = { Todo: 'slate', 'In Progress': 'blue', Blocked: 'red', Done: 'green' };
const PRIORITY_TONE = { High: 'red', Medium: 'amber', Low: 'slate' };

export const STATUSES = ['Todo', 'In Progress', 'Blocked', 'Done'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const RECURRENCES = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Every workday' },
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
];

export const StatusBadge = ({ status }) => <Badge tone={STATUS_TONE[status]}>{status}</Badge>;
export const PriorityBadge = ({ priority }) => <Badge tone={PRIORITY_TONE[priority]}>{priority}</Badge>;

export function DueLabel({ task }) {
  if (task.isOverdue) {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5 text-xs font-medium text-red-700">
        <AlertTriangle className="h-3.5 w-3.5" />
        Overdue: original due date {fmtDate(task.originalDueDate || task.dueDate)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
      <CalendarClock className="h-3.5 w-3.5" /> Due {fmtDate(task.dueDate)}
    </span>
  );
}

export const RepeatTag = ({ recurrence }) =>
  recurrence && recurrence !== 'none' ? (
    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
      <Repeat className="h-3.5 w-3.5" /> {RECURRENCES.find((r) => r.value === recurrence)?.label}
    </span>
  ) : null;

export const CarryTag = ({ task }) =>
  task.carryForwardCount > 0 && task.status !== 'Done' ? (
    <span className="inline-flex items-center gap-1 text-xs text-amber-800">
      <RotateCw className="h-3.5 w-3.5" /> Carried forward {task.carryForwardCount} {task.carryForwardCount === 1 ? 'day' : 'days'}
    </span>
  ) : null;
