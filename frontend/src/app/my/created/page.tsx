'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Task, TaskStatusName, TASK_STATUS_LABELS } from '@/types';
import TaskCard from '@/components/TaskCard';
import { PlusCircle } from 'lucide-react';

const TABS: { key: string; label: string; statuses: TaskStatusName[] }[] = [
  { key: 'all', label: 'Все', statuses: [] },
  { key: 'draft', label: 'Черновики', statuses: ['draft'] },
  { key: 'active', label: 'Активные', statuses: ['published', 'executor_chosen', 'in_progress', 'on_review'] },
  { key: 'done', label: 'Завершённые', statuses: ['completed'] },
];

export default function MyCreatedTasksPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    const active = TABS.find(t => t.key === tab)!;
    const params = active.statuses.length
      ? '?' + active.statuses.map(s => `statuses=${s}`).join('&')
      : '';
    api.get(`/users/me/created-tasks${params}`)
      .then(r => setTasks(r.data))
      .finally(() => setLoading(false));
  }, [user, tab]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Мои задачи</h1>
        <Link href="/tasks/new" className="btn-primary btn-sm">
          <PlusCircle size={15} /> Создать задачу
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-lg w-fit">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 text-sm rounded-md font-medium transition-colors ${
              tab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Загружаем...</div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-12 space-y-3">
          <p className="text-slate-400">Задач нет</p>
          <Link href="/tasks/new" className="btn-primary btn-sm inline-flex">
            Создать первую задачу
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {tasks.map(t => <TaskCard key={t.id} task={t} />)}
        </div>
      )}
    </div>
  );
}
