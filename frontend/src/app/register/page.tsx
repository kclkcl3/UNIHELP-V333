'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { GraduationCap } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    lastName: '', firstName: '', middleName: '', email: '', password: '', confirm: '',
  });
  const [loading, setLoading] = useState(false);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) { toast.error('Пароли не совпадают'); return; }
    setLoading(true);
    try {
      await register({
        firstName: form.firstName,
        lastName: form.lastName,
        middleName: form.middleName || undefined,
        email: form.email,
        password: form.password,
      });
      router.push('/tasks');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10">
      <div className="card p-8 space-y-6">
        <div className="text-center">
          <GraduationCap size={36} className="text-indigo-600 mx-auto mb-2" />
          <h1 className="text-2xl font-bold">Регистрация</h1>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Фамилия *</label>
              <input className="input" required value={form.lastName} onChange={set('lastName')} />
            </div>
            <div>
              <label className="label">Имя *</label>
              <input className="input" required value={form.firstName} onChange={set('firstName')} />
            </div>
          </div>
          <div>
            <label className="label">Отчество</label>
            <input className="input" value={form.middleName} onChange={set('middleName')} />
          </div>
          <div>
            <label className="label">Email *</label>
            <input className="input" type="email" required value={form.email} onChange={set('email')} />
          </div>
          <div>
            <label className="label">Пароль *</label>
            <input className="input" type="password" required minLength={6} value={form.password} onChange={set('password')} />
          </div>
          <div>
            <label className="label">Повторите пароль *</label>
            <input className="input" type="password" required value={form.confirm} onChange={set('confirm')} />
          </div>
          <button className="btn-primary w-full justify-center" disabled={loading}>
            {loading ? 'Регистрация...' : 'Зарегистрироваться'}
          </button>
        </form>
        <p className="text-center text-sm text-slate-500">
          Уже есть аккаунт?{' '}
          <Link href="/login" className="text-indigo-600 hover:underline">Войти</Link>
        </p>
      </div>
    </div>
  );
}
