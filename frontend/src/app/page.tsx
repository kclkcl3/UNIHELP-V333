'use client';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { BookOpen, Users, Star, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="text-center py-16 space-y-6">
        <h1 className="text-4xl font-bold text-slate-900">
          Взаимопомощь внутри университета
        </h1>
        <p className="text-lg text-slate-500 max-w-xl mx-auto">
          Помогай другим студентам и получай помощь сам — без денег, только навыки и доброе отношение.
        </p>
        {user ? (
          <div className="flex gap-3 justify-center">
            <Link href="/tasks" className="btn-primary">
              Смотреть задачи <ArrowRight size={16} />
            </Link>
            <Link href="/tasks/new" className="btn-secondary">
              Создать задачу
            </Link>
          </div>
        ) : (
          <div className="flex gap-3 justify-center">
            <Link href="/register" className="btn-primary">
              Присоединиться <ArrowRight size={16} />
            </Link>
            <Link href="/login" className="btn-secondary">
              Войти
            </Link>
          </div>
        )}
      </section>

      {/* Features */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { icon: BookOpen, title: 'Публикуй задачи', text: 'Опиши что нужно сделать, укажи навыки и дедлайн.' },
          { icon: Users, title: 'Находи помощников', text: 'Студенты откликаются, ты выбираешь лучшего.' },
          { icon: Star, title: 'Строй репутацию', text: 'Рейтинг формируется из оценок заказчиков.' },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="card p-6 space-y-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
              <Icon size={20} className="text-indigo-600" />
            </div>
            <h3 className="font-semibold text-slate-900">{title}</h3>
            <p className="text-slate-500 text-sm">{text}</p>
          </div>
        ))}
      </section>

      <section className="text-center">
        <Link href="/tasks" className="btn-secondary">
          Посмотреть открытые задачи <ArrowRight size={16} />
        </Link>
      </section>
    </div>
  );
}
