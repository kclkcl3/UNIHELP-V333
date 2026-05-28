'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import SkillSelector from '@/components/SkillSelector';
import { Skill, Category, Task } from '@/types';
import toast from 'react-hot-toast';

interface Props { taskId?: number }

export default function TaskForm({ taskId }: Props) {
  const { user } = useAuth();
  const router = useRouter();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', deadline: '', categoryId: '', skillIds: [] as number[],
  });

  useEffect(() => {
    api.get('/skills').then(r => setSkills(r.data));
    api.get('/categories').then(r => setCategories(r.data));
    if (taskId) {
      api.get(`/tasks/${taskId}`).then(r => {
        const t: Task = r.data;
        setForm({
          title: t.title,
          description: t.description,
          deadline: t.deadline.slice(0, 16),
          categoryId: String(t.categoryId),
          skillIds: t.skills.map(s => s.skillId),
        });
      });
    }
  }, [taskId]);

  const createSkill = async (name: string): Promise<Skill> => {
    const { data } = await api.post('/skills', { name });
    setSkills(prev => [...prev, data]);
    return data;
  };

  const submit = async (e: React.FormEvent, publish = false) => {
    e.preventDefault();
    if (!user) { router.push('/login'); return; }
    setLoading(true);
    try {
      if (taskId) {
        await api.patch(`/tasks/${taskId}`, {
          ...form,
          categoryId: Number(form.categoryId),
          skillIds: form.skillIds,
        });
        toast.success('Задача обновлена');
        router.push(`/tasks/${taskId}`);
      } else {
        const { data } = await api.post('/tasks', {
          ...form,
          categoryId: Number(form.categoryId),
          skillIds: form.skillIds,
        });
        if (publish) {
          await api.post(`/tasks/${data.id}/transition`, { status: 'published' });
          toast.success('Задача опубликована');
        } else {
          toast.success('Черновик сохранён');
        }
        router.push(`/tasks/${data.id}`);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Ошибка');
    } finally {
      setLoading(false);
    }
  };

  const minDeadline = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">{taskId ? 'Редактировать задачу' : 'Новая задача'}</h1>
      <form className="card p-6 space-y-5">
        <div>
          <label className="label">Заголовок *</label>
          <input className="input" required value={form.title}
            onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            placeholder="Кратко опиши суть задачи" />
        </div>
        <div>
          <label className="label">Описание *</label>
          <textarea className="input min-h-[120px] resize-y" required value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            placeholder="Подробно опиши, что нужно сделать..." />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Категория *</label>
            <select className="input" required value={form.categoryId}
              onChange={e => setForm(p => ({ ...p, categoryId: e.target.value }))}>
              <option value="">Выберите...</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Дедлайн *</label>
            <input className="input" type="datetime-local" required min={minDeadline}
              value={form.deadline}
              onChange={e => setForm(p => ({ ...p, deadline: e.target.value }))} />
          </div>
        </div>
        <div>
          <label className="label">Требуемые навыки</label>
          <SkillSelector
            allSkills={skills}
            selected={form.skillIds}
            onChange={ids => setForm(p => ({ ...p, skillIds: ids }))}
            onCreateSkill={createSkill}
          />
        </div>
        <div className="flex gap-3 pt-2">
          {!taskId && (
            <button type="button" onClick={e => submit(e, false)} disabled={loading}
              className="btn-secondary flex-1 justify-center">
              Сохранить черновик
            </button>
          )}
          <button type="button" onClick={e => submit(e, !taskId)} disabled={loading}
            className="btn-primary flex-1 justify-center">
            {loading ? 'Сохраняем...' : taskId ? 'Сохранить' : 'Опубликовать'}
          </button>
        </div>
      </form>
    </div>
  );
}
