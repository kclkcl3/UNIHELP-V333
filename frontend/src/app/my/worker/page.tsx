'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Task, TaskStatusName } from '@/types';
import TaskCard from '@/components/TaskCard';
import Link from 'next/link';
import { Search } from 'lucide-react';

const TABS = [
  { key: 'all', label: 'Все', statuses: [] as TaskStatusName[] },
  { key: 'active', label: 'Активные', statuses: ['in_progress', 'on_review'] as TaskStatusName[] },
  { key: 'done', label: 'Завершённые', statuses: ['completed'] as TaskStatusName[] },
];

export default function MyWorkerTasksPage() {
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
    api.get(`/users/me/worker-tasks${params}`)
      .then(r => setTasks(r.data))
      .finally(() => setLoading(false));
  }, [user, tab]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Работаю</h1>
      <p className="text-slate-500 text-sm">Задачи, в которых вы являетесь исполнителем или ожидаете ответа на отклик.</p>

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
          <Link href="/tasks" className="btn-primary btn-sm inline-flex">
            <Search size={14} /> Найти задачу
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
