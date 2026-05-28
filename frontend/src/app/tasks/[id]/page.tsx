'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Task, Comment, Response, TASK_STATUS_LABELS } from '@/types';
import StatusBadge from '@/components/StatusBadge';
import { StarRating, StarPicker } from '@/components/StarRating';
import toast from 'react-hot-toast';
import {
  Clock, Tag, User, Edit, Trash2, MessageSquare, Pin,
  ChevronRight, AlertCircle, CheckCircle, RefreshCw, Send,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';

export default function TaskDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const router = useRouter();
  const taskId = Number(id);

  const [task, setTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [responseText, setResponseText] = useState('');
  const [respondingModal, setRespondingModal] = useState(false);
  const [reviewModal, setReviewModal] = useState<'complete' | 'reopen' | null>(null);
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');

  const load = async () => {
    try {
      const [taskRes, commentsRes] = await Promise.all([
        api.get(`/tasks/${taskId}`),
        api.get(`/tasks/${taskId}/comments`),
      ]);
      setTask(taskRes.data);
      setComments(commentsRes.data);
    } catch {
      router.push('/tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [taskId]);

  if (loading) return <div className="text-center py-16 text-slate-400">Загружаем...</div>;
  if (!task) return null;

  const status = task.taskStatus.name;
  const isCustomer = user?.id === task.customerStudentId;
  const isExecutor = user?.id === task.executorStudentId;
  const myResponse = task.responses?.find(r => r.responderStudentId === user?.id);

  const transition = async (toStatus: string, opts?: { rating?: number; reviewText?: string }) => {
    try {
      await api.post(`/tasks/${taskId}/transition`, { status: toStatus, ...opts });
      toast.success(`Статус: ${TASK_STATUS_LABELS[toStatus as any]}`);
      await load();
      setReviewModal(null);
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Ошибка');
    }
  };

  const submitResponse = async () => {
    if (!responseText.trim()) return;
    try {
      await api.post(`/tasks/${taskId}/responses`, { commentText: responseText });
      toast.success('Отклик отправлен');
      setResponseText('');
      setRespondingModal(false);
      await load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Ошибка');
    }
  };

  const withdrawResponse = async () => {
    if (!myResponse) return;
    try {
      await api.delete(`/responses/${myResponse.id}`);
      toast.success('Отклик отозван');
      await load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Ошибка');
    }
  };

  const acceptResponse = async (responseId: number) => {
    try {
      await api.post(`/responses/${responseId}/accept`);
      toast.success('Исполнитель выбран!');
      await load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Ошибка');
    }
  };

  const submitComment = async () => {
    if (!commentText.trim()) return;
    try {
      await api.post(`/tasks/${taskId}/comments`, {
        commentText,
        parentCommentId: replyTo?.id,
      });
      setCommentText('');
      setReplyTo(null);
      const r = await api.get(`/tasks/${taskId}/comments`);
      setComments(r.data);
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Ошибка');
    }
  };

  const deleteComment = async (commentId: number) => {
    await api.delete(`/tasks/${taskId}/comments/${commentId}`);
    const r = await api.get(`/tasks/${taskId}/comments`);
    setComments(r.data);
  };

  const pinComment = async (commentId: number) => {
    await api.patch(`/tasks/${taskId}/comments/${commentId}/pin`);
    const r = await api.get(`/tasks/${taskId}/comments`);
    setComments(r.data);
  };

  const deleteTask = async () => {
    if (!confirm('Удалить задачу?')) return;
    await api.delete(`/tasks/${taskId}`);
    toast.success('Задача удалена');
    router.push('/my/created');
  };

  const canParticipate = user && !isCustomer && !isExecutor && status === 'published';
  const alreadyResponded = !!myResponse;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="card p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold flex-1">{task.title}</h1>
          <StatusBadge status={status} />
        </div>

        <p className="text-slate-600 whitespace-pre-wrap">{task.description}</p>

        <div className="flex flex-wrap gap-1">
          {task.skills.map(s => (
            <span key={s.id} className="badge bg-indigo-50 text-indigo-700">{s.skill.name}</span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
          <span className="flex items-center gap-1.5"><Tag size={14} />{task.category.name}</span>
          <Link href={`/profile/${task.customerStudentId}`} className="flex items-center gap-1.5 hover:text-indigo-600">
            <User size={14} />
            {task.customer.lastName} {task.customer.firstName}
            <span className="text-xs text-slate-400">(заказчик)</span>
          </Link>
          {task.executor && (
            <Link href={`/profile/${task.executorStudentId}`} className="flex items-center gap-1.5 hover:text-indigo-600">
              <User size={14} />
              {task.executor.lastName} {task.executor.firstName}
              <span className="text-xs text-slate-400">(исполнитель)</span>
            </Link>
          )}
          <span className="flex items-center gap-1.5">
            <Clock size={14} />
            Дедлайн: {format(new Date(task.deadline), 'd MMM yyyy HH:mm', { locale: ru })}
          </span>
        </div>

        {/* Review */}
        {task.review && (
          <div className="bg-green-50 rounded-lg p-3 flex items-center gap-3">
            <CheckCircle size={16} className="text-green-600" />
            <span className="text-sm text-green-700">Оценка исполнителя:</span>
            <StarRating rating={task.review.rating} />
            {task.review.reviewText && <span className="text-sm text-slate-600">«{task.review.reviewText}»</span>}
          </div>
        )}

        {/* Customer actions */}
        {isCustomer && (
          <div className="border-t pt-4 space-y-3">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">Управление задачей</p>
            <div className="flex flex-wrap gap-2">
              {status === 'draft' && (
                <>
                  <button onClick={() => transition('published')} className="btn-primary btn-sm">
                    <Send size={14} /> Опубликовать
                  </button>
                  <Link href={`/tasks/${taskId}/edit`} className="btn-secondary btn-sm">
                    <Edit size={14} /> Редактировать
                  </Link>
                  <button onClick={deleteTask} className="btn-danger btn-sm">
                    <Trash2 size={14} /> Удалить
                  </button>
                </>
              )}
              {status === 'on_review' && (
                <>
                  <button onClick={() => setReviewModal('complete')} className="btn-primary btn-sm">
                    <CheckCircle size={14} /> Принять работу
                  </button>
                  <button onClick={() => transition('in_progress')} className="btn-secondary btn-sm">
                    <RefreshCw size={14} /> Вернуть на доработку
                  </button>
                  <button onClick={() => setReviewModal('reopen')} className="btn-ghost btn-sm text-orange-600">
                    <AlertCircle size={14} /> Сменить исполнителя
                  </button>
                </>
              )}
              {status === 'in_progress' && (
                <button onClick={() => setReviewModal('reopen')} className="btn-ghost btn-sm text-orange-600">
                  <AlertCircle size={14} /> Сменить исполнителя
                </button>
              )}
            </div>
          </div>
        )}

        {/* Executor actions */}
        {isExecutor && status === 'in_progress' && (
          <div className="border-t pt-4">
            <button onClick={() => transition('on_review')} className="btn-primary btn-sm">
              <Send size={14} /> Отправить на проверку
            </button>
          </div>
        )}

        {/* Respond button */}
        {canParticipate && !alreadyResponded && (
          <div className="border-t pt-4">
            <button onClick={() => setRespondingModal(true)} className="btn-primary btn-sm">
              Откликнуться
            </button>
          </div>
        )}
        {alreadyResponded && myResponse?.status.name === 'pending' && (
          <div className="border-t pt-4 flex items-center gap-3">
            <span className="text-sm text-slate-500 flex items-center gap-1.5">
              <CheckCircle size={14} className="text-green-500" />
              Вы откликнулись: «{myResponse.commentText}»
            </span>
            <button onClick={withdrawResponse} className="btn-ghost btn-sm text-red-500">
              Отозвать
            </button>
          </div>
        )}
      </div>

      {/* Responses — visible to customer on published tasks */}
      {isCustomer && status === 'published' && (task._count?.responses || 0) > 0 && (
        <ResponsesList taskId={taskId} onAccept={acceptResponse} onReload={load} />
      )}

      {/* Comments */}
      <div className="card p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2">
          <MessageSquare size={18} /> Комментарии
        </h2>

        {comments.length === 0 && <p className="text-sm text-slate-400">Комментариев пока нет</p>}

        {comments.map(c => (
          <CommentItem
            key={c.id}
            comment={c}
            userId={user?.id}
            isParticipant={isCustomer || isExecutor}
            onDelete={deleteComment}
            onPin={pinComment}
            onReply={c => { setReplyTo(c); }}
          />
        ))}

        {user && (
          <div className="space-y-2 border-t pt-4">
            {replyTo && (
              <div className="text-xs text-slate-500 flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded">
                <ChevronRight size={12} />
                Ответ на: «{replyTo.commentText.slice(0, 60)}»
                <button onClick={() => setReplyTo(null)} className="ml-auto text-slate-400 hover:text-red-500">✕</button>
              </div>
            )}
            <div className="flex gap-2">
              <input
                className="input flex-1"
                placeholder="Написать комментарий..."
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && submitComment()}
              />
              <button onClick={submitComment} className="btn-primary" disabled={!commentText.trim()}>
                <Send size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {respondingModal && (
        <Modal onClose={() => setRespondingModal(false)} title="Отклик на задачу">
          <div className="space-y-3">
            <p className="text-sm text-slate-500">Напиши несколько слов о своей мотивации и опыте</p>
            <textarea
              className="input min-h-[100px]"
              placeholder="Почему ты хочешь помочь с этой задачей?"
              value={responseText}
              onChange={e => setResponseText(e.target.value)}
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setRespondingModal(false)} className="btn-secondary btn-sm">Отмена</button>
              <button onClick={submitResponse} className="btn-primary btn-sm" disabled={!responseText.trim()}>
                Откликнуться
              </button>
            </div>
          </div>
        </Modal>
      )}

      {reviewModal && (
        <Modal onClose={() => setReviewModal(null)} title={reviewModal === 'complete' ? 'Принять работу' : 'Сменить исполнителя'}>
          <div className="space-y-4">
            <div>
              <label className="label">Оценка исполнителю {reviewModal === 'complete' ? '*' : '(необязательно)'}</label>
              <StarPicker value={rating} onChange={setRating} />
            </div>
            <div>
              <label className="label">Отзыв (необязательно)</label>
              <textarea className="input" rows={3} value={reviewText} onChange={e => setReviewText(e.target.value)} />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setReviewModal(null)} className="btn-secondary btn-sm">Отмена</button>
              <button
                onClick={() => {
                  if (reviewModal === 'complete') {
                    if (!rating) { toast.error('Укажи оценку'); return; }
                    transition('completed', { rating, reviewText });
                  } else {
                    transition('published', { rating: rating || undefined, reviewText: reviewText || undefined });
                  }
                }}
                className="btn-primary btn-sm"
              >
                {reviewModal === 'complete' ? 'Завершить задачу' : 'Переоткрыть задачу'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ResponsesList({ taskId, onAccept, onReload }: { taskId: number; onAccept: (id: number) => void; onReload: () => void }) {
  const [responses, setResponses] = useState<Response[]>([]);

  useEffect(() => {
    api.get(`/tasks/${taskId}/responses`).then(r => setResponses(r.data));
  }, [taskId]);

  const pending = responses.filter(r => r.status.name === 'pending');

  if (pending.length === 0) return null;

  return (
    <div className="card p-6 space-y-4">
      <h2 className="font-semibold">Отклики ({pending.length})</h2>
      {pending.map(r => {
        const avgRating = r.responder.reviewsReceived?.length
          ? r.responder.reviewsReceived.reduce((s, x) => s + x.rating, 0) / r.responder.reviewsReceived.length
          : 0;
        return (
          <div key={r.id} className="border border-slate-100 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <Link href={`/profile/${r.responderStudentId}`} className="font-medium hover:text-indigo-600">
                {r.responder.lastName} {r.responder.firstName}
              </Link>
              <StarRating rating={avgRating} size={14} />
            </div>
            <p className="text-sm text-slate-600">«{r.commentText}»</p>
            <div className="flex flex-wrap gap-1">
              {r.responder.skills?.slice(0, 5).map(s => (
                <span key={s.id} className="badge bg-slate-100 text-slate-600 text-xs">{s.skill.name}</span>
              ))}
            </div>
            <button onClick={() => onAccept(r.id)} className="btn-primary btn-sm">
              Выбрать исполнителем
            </button>
          </div>
        );
      })}
    </div>
  );
}

function CommentItem({ comment, userId, isParticipant, onDelete, onPin, onReply }: {
  comment: Comment; userId?: number; isParticipant: boolean;
  onDelete: (id: number) => void; onPin: (id: number) => void; onReply: (c: Comment) => void;
}) {
  return (
    <div className={`space-y-2 ${comment.isPinned ? 'bg-yellow-50 -mx-2 px-2 py-2 rounded-lg' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-medium text-indigo-700 flex-shrink-0">
          {comment.author.firstName[0]}{comment.author.lastName[0]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link href={`/profile/${comment.author.id}`} className="text-sm font-medium hover:text-indigo-600">
              {comment.author.lastName} {comment.author.firstName}
            </Link>
            <span className="text-xs text-slate-400">
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: ru })}
            </span>
            {comment.isPinned && <span className="badge bg-yellow-100 text-yellow-700 text-xs"><Pin size={10} /> Закреплён</span>}
          </div>
          <p className={`text-sm mt-0.5 ${comment.deleted ? 'text-slate-400 italic' : 'text-slate-700'}`}>
            {comment.commentText}
          </p>
          {!comment.deleted && (
            <div className="flex items-center gap-2 mt-1">
              {userId && (
                <button onClick={() => onReply(comment)} className="text-xs text-slate-400 hover:text-indigo-600">
                  Ответить
                </button>
              )}
              {isParticipant && (
                <button onClick={() => onPin(comment.id)} className="text-xs text-slate-400 hover:text-yellow-600">
                  {comment.isPinned ? 'Открепить' : 'Закрепить'}
                </button>
              )}
              {userId === comment.author.id && (
                <button onClick={() => onDelete(comment.id)} className="text-xs text-red-400 hover:text-red-600">
                  Удалить
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {comment.replies?.map(reply => (
        <div key={reply.id} className="ml-11">
          <CommentItem
            comment={reply}
            userId={userId}
            isParticipant={isParticipant}
            onDelete={onDelete}
            onPin={onPin}
            onReply={onReply}
          />
        </div>
      ))}
    </div>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="card p-6 w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-lg">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
