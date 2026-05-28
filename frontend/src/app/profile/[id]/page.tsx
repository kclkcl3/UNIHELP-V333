'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Student, Skill } from '@/types';
import { StarRating } from '@/components/StarRating';
import SkillSelector from '@/components/SkillSelector';
import toast from 'react-hot-toast';
import { User, Star, Briefcase, ListTodo, Mail, PenLine } from 'lucide-react';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

export default function ProfilePage() {
  const { id } = useParams();
  const { user: me, refresh } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [allSkills, setAllSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', middleName: '' });
  const [selectedSkills, setSelectedSkills] = useState<number[]>([]);

  const isMe = me?.id === Number(id);

  const load = async () => {
    try {
      const [profileRes, skillsRes] = await Promise.all([
        api.get(`/users/${id}`),
        api.get('/skills'),
      ]);
      setStudent(profileRes.data);
      setAllSkills(skillsRes.data);
      setSelectedSkills(profileRes.data.skills?.map((s: any) => s.skillId) || []);
      setForm({
        firstName: profileRes.data.firstName,
        lastName: profileRes.data.lastName,
        middleName: profileRes.data.middleName || '',
      });
    } catch {
      //
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  if (loading) return <div className="text-center py-16 text-slate-400">Загружаем...</div>;
  if (!student) return <div className="text-center py-16 text-slate-400">Пользователь не найден</div>;

  const fullName = `${student.lastName} ${student.firstName}${student.middleName ? ' ' + student.middleName : ''}`;

  const saveProfile = async () => {
    try {
      await api.patch('/users/me', form);
      toast.success('Профиль обновлён');
      setEditMode(false);
      await load();
      await refresh();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Ошибка');
    }
  };

  const syncSkills = async (newIds: number[]) => {
    const current = student.skills?.map(s => s.skillId) || [];
    const toAdd = newIds.filter(id => !current.includes(id));
    const toRemove = current.filter(id => !newIds.includes(id));
    await Promise.all([
      ...toAdd.map(id => api.post(`/users/me/skills/${id}`)),
      ...toRemove.map(id => api.delete(`/users/me/skills/${id}`)),
    ]);
    setSelectedSkills(newIds);
    await load();
    toast.success('Навыки обновлены');
  };

  const createSkill = async (name: string): Promise<Skill> => {
    const { data } = await api.post('/skills', { name });
    setAllSkills(prev => [...prev, data]);
    return data;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header card */}
      <div className="card p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-2xl font-bold text-indigo-600">
              {student.firstName[0]}{student.lastName[0]}
            </div>
            <div>
              {editMode ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label text-xs">Фамилия</label>
                      <input className="input text-sm" value={form.lastName}
                        onChange={e => setForm(p => ({ ...p, lastName: e.target.value }))} />
                    </div>
                    <div>
                      <label className="label text-xs">Имя</label>
                      <input className="input text-sm" value={form.firstName}
                        onChange={e => setForm(p => ({ ...p, firstName: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <label className="label text-xs">Отчество</label>
                    <input className="input text-sm" value={form.middleName}
                      onChange={e => setForm(p => ({ ...p, middleName: e.target.value }))} />
                  </div>
                </div>
              ) : (
                <h1 className="text-xl font-bold text-slate-900">{fullName}</h1>
              )}
              <div className="flex items-center gap-1 text-slate-500 text-sm mt-1">
                <Mail size={13} />{student.email}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                На платформе с {format(new Date(student.registrationDate), 'd MMMM yyyy', { locale: ru })}
              </div>
            </div>
          </div>

          {isMe && (
            editMode ? (
              <div className="flex gap-2">
                <button onClick={() => setEditMode(false)} className="btn-secondary btn-sm">Отмена</button>
                <button onClick={saveProfile} className="btn-primary btn-sm">Сохранить</button>
              </div>
            ) : (
              <button onClick={() => setEditMode(true)} className="btn-secondary btn-sm">
                <PenLine size={14} /> Редактировать
              </button>
            )
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 border-t pt-4">
          <div className="text-center">
            <StarRating rating={student.rating || 0} />
            <div className="text-xs text-slate-400 mt-1">Рейтинг</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-slate-900">{student.completedAsExecutor ?? 0}</div>
            <div className="text-xs text-slate-400">Выполнено задач</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-slate-900">{student.createdTasks ?? 0}</div>
            <div className="text-xs text-slate-400">Создано задач</div>
          </div>
        </div>
      </div>

      {/* Skills */}
      <div className="card p-6 space-y-3">
        <h2 className="font-semibold flex items-center gap-2"><Star size={16} className="text-yellow-500" />Навыки</h2>
        {isMe ? (
          <SkillSelector
            allSkills={allSkills}
            selected={selectedSkills}
            onChange={syncSkills}
            onCreateSkill={createSkill}
          />
        ) : (
          <div className="flex flex-wrap gap-1">
            {student.skills?.length ? (
              student.skills.map(s => (
                <span key={s.id} className="badge bg-indigo-50 text-indigo-700">{s.skill.name}</span>
              ))
            ) : (
              <p className="text-sm text-slate-400">Навыки не указаны</p>
            )}
          </div>
        )}
      </div>

      {/* Reviews */}
      {(student.reviewsReceived?.length || 0) > 0 && (
        <div className="card p-6 space-y-4">
          <h2 className="font-semibold flex items-center gap-2"><Star size={16} className="text-yellow-500" />Отзывы</h2>
          {student.reviewsReceived!.map(r => (
            <div key={r.id} className="border-b last:border-0 pb-4 last:pb-0 space-y-1">
              <div className="flex items-center justify-between">
                <Link href={`/profile/${r.reviewer?.id}`} className="text-sm font-medium hover:text-indigo-600">
                  {r.reviewer?.lastName} {r.reviewer?.firstName}
                </Link>
                <StarRating rating={r.rating} size={14} />
              </div>
              {r.reviewText && <p className="text-sm text-slate-600">«{r.reviewText}»</p>}
              {r.task && (
                <Link href={`/tasks/${r.task.id}`} className="text-xs text-slate-400 hover:text-indigo-600">
                  задача: {r.task.title}
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {/* My tasks links */}
      {isMe && (
        <div className="grid grid-cols-2 gap-4">
          <Link href="/my/created" className="card p-4 flex items-center gap-3 hover:border-indigo-300 transition-colors">
            <ListTodo size={20} className="text-indigo-500" />
            <div>
              <div className="font-medium text-sm">Мои задачи</div>
              <div className="text-xs text-slate-400">Задачи, которые я создал</div>
            </div>
          </Link>
          <Link href="/my/worker" className="card p-4 flex items-center gap-3 hover:border-indigo-300 transition-colors">
            <Briefcase size={20} className="text-green-500" />
            <div>
              <div className="font-medium text-sm">Работаю</div>
              <div className="text-xs text-slate-400">Задачи, где я исполнитель</div>
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}
