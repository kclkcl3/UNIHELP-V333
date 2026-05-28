import { TASK_STATUS_COLORS, TASK_STATUS_LABELS, TaskStatusName } from '@/types';

export default function StatusBadge({ status }: { status: TaskStatusName }) {
  return (
    <span className={`badge ${TASK_STATUS_COLORS[status]}`}>
      {TASK_STATUS_LABELS[status]}
    </span>
  );
}
