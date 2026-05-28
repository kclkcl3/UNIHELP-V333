'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { GraduationCap, LogOut, User, PlusCircle, ListTodo, Briefcase } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-indigo-600 text-lg">
          <GraduationCap size={22} />
          UniHelp
        </Link>

        <div className="flex items-center gap-1">
          <Link href="/tasks" className="btn-ghost btn-sm hidden sm:flex">
            Задачи
          </Link>

          {user ? (
            <>
              <Link href="/tasks/new" className="btn-ghost btn-sm hidden sm:flex">
                <PlusCircle size={15} />
                Создать
              </Link>
              <Link href="/my/created" className="btn-ghost btn-sm hidden sm:flex">
                <ListTodo size={15} />
                Мои задачи
              </Link>
              <Link href="/my/worker" className="btn-ghost btn-sm hidden sm:flex">
                <Briefcase size={15} />
                Работаю
              </Link>
              <Link href={`/profile/${user.id}`} className="btn-ghost btn-sm">
                <User size={15} />
                <span className="hidden sm:inline">{user.firstName}</span>
              </Link>
              <button onClick={handleLogout} className="btn-ghost btn-sm text-red-500">
                <LogOut size={15} />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">Войти</Link>
              <Link href="/register" className="btn-primary btn-sm">Регистрация</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
