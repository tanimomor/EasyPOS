import { formatDate, isoDate } from '@/shared/lib/format';
import { RecordForm } from '@/shared/ui/record-form';
import { mutedCell, RecordList, statusPill } from '@/shared/ui/record-list';
import { useEmployees } from '@/features/employee';
import { tasks, type Task } from '../tasks-data';

const PRIORITY_TONE = { Low: 'neutral', Normal: 'blue', High: 'red' } as const;
const STATUS_TONE = { Pending: 'yellow', 'In Progress': 'blue', Completed: 'green' } as const;

/** Task Entry: a task for the shop, with a priority, a status and who it is assigned to. */
export function TaskPage() {
  const people = useEmployees();
  return (
    <RecordForm<Task>
      title="Task Entry"
      description="Add a task for the shop"
      collection={tasks}
      refPrefix="TASK"
      refKey="title"
      noun="Task"
      listPath="/security/task-list"
      listLabel="List"
      blank={(ref) => ({
        taskNo: ref,
        date: isoDate(),
        remindDate: '',
        title: '',
        description: '',
        priority: 'Normal',
        status: 'Pending',
        completed: false,
        assignedToId: null,
        assignedToName: '',
        reminded: false,
        entry: '',
        createdAt: '',
      })}
      sections={[
        {
          cols: 3,
          fields: [
            { key: 'taskNo', label: 'Task Number', kind: 'readonly' },
            { key: 'date', label: 'Date', kind: 'date', required: true },
            { key: 'remindDate', label: 'Remind Date', kind: 'date' },
          ],
        },
        { cols: 1, fields: [{ key: 'title', label: 'Task Name', required: true }] },
        { cols: 1, fields: [{ key: 'description', label: 'Description', kind: 'textarea' }] },
        {
          cols: 3,
          fields: [
            { key: 'priority', label: 'Priority', kind: 'select', options: ['Low', 'Normal', 'High'] },
            { key: 'status', label: 'Status', kind: 'select', options: ['Pending', 'In Progress', 'Completed'] },
            { key: 'completed', label: 'Completion Status', kind: 'switch' },
          ],
        },
        {
          cols: 1,
          fields: [{ key: 'assignedToId', label: 'Assign To User', kind: 'select', options: people.map((p) => ({ value: p.id, label: p.name })) }],
        },
      ]}
    />
  );
}

export function TaskListPage() {
  return (
    <RecordList<Task>
      title="Task List"
      description="Every task, newest first"
      collection={tasks}
      addLabel="Add New Task"
      addPath="/security/task"
      dateOf={(t) => t.date}
      placeholder="Task number / name / assignee"
      textOf={(t) => `${t.taskNo} ${t.title} ${t.assignedToName}`}
      empty="No tasks found."
      columns={[
        { header: 'Task No', cell: (t) => t.taskNo },
        { header: 'Date', cell: (t) => formatDate(t.date) },
        { header: 'Remind Date', cell: (t) => (t.remindDate ? formatDate(t.remindDate) : '') },
        { header: 'Task Name', cell: (t) => t.title },
        { header: 'Description', cell: (t) => mutedCell(t.description) },
        { header: 'Priority', cell: (t) => statusPill(t.priority, PRIORITY_TONE[t.priority]) },
        { header: 'Status', cell: (t) => statusPill(t.status, STATUS_TONE[t.status]) },
        { header: 'Assigned To', cell: (t) => mutedCell(t.assignedToName) },
        { header: 'Complete', cell: (t) => statusPill(t.completed ? 'Yes' : 'No', t.completed ? 'green' : 'neutral') },
        { header: 'Reminded', cell: (t) => statusPill(t.reminded ? 'Yes' : 'No', t.reminded ? 'red' : 'neutral') },
      ]}
    />
  );
}
