import Link from 'next/link';
import { Task } from '@/types';
import StatusBadge from './StatusBadge';
import { Clock, User, Tag, MessageSquare, Users } from 'lucide-react';
import { formatDistanceToNow, isPast, differenceInHours } from 'date-fns';
import { ru } from 'date-fns/locale';

export default function TaskCard({ task }: { task: Task }) {
  const deadline = new Date(task.deadline);
  const urgent = !isPast(deadline) && differenceInHours(deadline, new Date()) < 24;
  const overdue = isPast(deadline);

  return (
    <Link href={`/tasks/${task.id}`}>
      <div className="card p-5 hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-900 line-clamp-2 flex-1">{task.title}</h3>
          <StatusBadge status={task.taskStatus.name} />
        </div>

        <p className="text-sm text-slate-500 line-clamp-2">{task.description}</p>

        <div className="flex flex-wrap gap-1">
          {task.skills?.slice(0, 4).map(s => (
            <span key={s.id} className="badge bg-indigo-50 text-indigo-700">{s.skill?.name}</span>
          ))}
          {(task.skills?.length ?? 0) > 4 && (
            <span className="badge bg-slate-100 text-slate-500">+{task.skills.length - 4}</span>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Tag size={12} />
              {task.category?.name}
            </span>
            {task.customer && (
              <span className="flex items-center gap-1">
                <User size={12} />
                {task.customer.lastName} {task.customer.firstName}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {task._count && (
              <>
                <span className="flex items-center gap-1"><Users size={12} />{task._count.responses}</span>
                <span className="flex items-center gap-1"><MessageSquare size={12} />{task._count.comments}</span>
              </>
            )}
            <span className={`flex items-center gap-1 ${urgent ? 'text-orange-500 font-medium' : overdue ? 'text-red-500' : ''}`}>
              <Clock size={12} />
              {overdue ? 'Просрочено' : formatDistanceToNow(deadline, { addSuffix: true, locale: ru })}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
