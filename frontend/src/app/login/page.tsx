'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import toast from 'react-hot-toast';
import { GraduationCap } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      router.push('/tasks');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Неверный email или пароль');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16">
      <div className="card p-8 space-y-6">
        <div className="text-center">
          <GraduationCap size={36} className="text-indigo-600 mx-auto mb-2" />
          <h1 className="text-2xl font-bold">Вход в UniHelp</h1>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" required value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
          </div>
          <div>
            <label className="label">Пароль</label>
            <input className="input" type="password" required value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
          </div>
          <button className="btn-primary w-full justify-center" disabled={loading}>
            {loading ? 'Входим...' : 'Войти'}
          </button>
        </form>
        <p className="text-center text-sm text-slate-500">
          Нет аккаунта?{' '}
          <Link href="/register" className="text-indigo-600 hover:underline">Зарегистрируйтесь</Link>
        </p>
      </div>
    </div>
  );
}
