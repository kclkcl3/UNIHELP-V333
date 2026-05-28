'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Task, Skill, Category } from '@/types';
import TaskCard from '@/components/TaskCard';
import SkillSelector from '@/components/SkillSelector';
import { Clock, Filter, SortAsc, SortDesc, X } from 'lucide-react';
import Link from 'next/link';

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedSkills, setSelectedSkills] = useState<number[]>([]);
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [sort, setSort] = useState<'asc' | 'desc' | ''>('');

  useEffect(() => {
    api.get('/skills').then(r => setSkills(r.data));
    api.get('/categories').then(r => setCategories(r.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    selectedSkills.forEach(id => params.append('skillIds', String(id)));
    if (categoryId) params.set('categoryId', String(categoryId));
    if (urgentOnly) params.set('urgentOnly', 'true');
    if (sort) params.set('sortByDeadline', sort);

    api.get(`/tasks?${params}`).then(r => {
      setTasks(r.data);
      setLoading(false);
    });
  }, [selectedSkills, categoryId, urgentOnly, sort]);

  const clearFilters = () => {
    setSelectedSkills([]);
    setCategoryId('');
    setUrgentOnly(false);
    setSort('');
  };

  const hasFilters = selectedSkills.length > 0 || categoryId || urgentOnly || sort;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Задачи</h1>
        <Link href="/tasks/new" className="btn-primary btn-sm">+ Создать задачу</Link>
      </div>

      {/* Filters */}
      <div className="card p-4 space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Filter size={15} />
          Фильтры и сортировка
          {hasFilters && (
            <button onClick={clearFilters} className="ml-auto text-red-500 flex items-center gap-1 hover:text-red-600">
              <X size={13} />Сбросить
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="lg:col-span-2">
            <label className="label">Навыки</label>
            <SkillSelector allSkills={skills} selected={selectedSkills} onChange={setSelectedSkills} />
          </div>

          <div>
            <label className="label">Категория</label>
            <select className="input" value={categoryId} onChange={e => setCategoryId(e.target.value ? Number(e.target.value) : '')}>
              <option value="">Все категории</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="label">Опции</label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="rounded" checked={urgentOnly} onChange={e => setUrgentOnly(e.target.checked)} />
              <Clock size={14} className="text-orange-500" />
              Дедлайн &lt; 24ч
            </label>
            <div className="flex gap-2 mt-1">
              <button
                onClick={() => setSort(sort === 'asc' ? '' : 'asc')}
                className={`btn-sm btn ${sort === 'asc' ? 'btn-primary' : 'btn-secondary'} flex-1`}
              >
                <SortAsc size={13} /> По дедлайну ↑
              </button>
              <button
                onClick={() => setSort(sort === 'desc' ? '' : 'desc')}
                className={`btn-sm btn ${sort === 'desc' ? 'btn-primary' : 'btn-secondary'} flex-1`}
              >
                <SortDesc size={13} /> ↓
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="text-center py-16 text-slate-400">Загружаем...</div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-16 text-slate-400 space-y-3">
          <p className="text-lg">Задач не найдено</p>
          <p className="text-sm">Попробуйте изменить фильтры или создайте новую задачу</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {tasks.map(t => <TaskCard key={t.id} task={t} />)}
        </div>
      )}
    </div>
  );
}
