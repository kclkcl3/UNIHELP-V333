'use client';
import TaskForm from '@/components/TaskForm';
import { useParams } from 'next/navigation';
export default function EditTaskPage() {
  const { id } = useParams();
  return <TaskForm taskId={Number(id)} />;
}
