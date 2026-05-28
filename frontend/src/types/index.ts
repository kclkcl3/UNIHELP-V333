export interface Student {
  id: number;
  firstName: string;
  lastName: string;
  middleName?: string;
  email: string;
  registrationDate: string;
  rating?: number;
  skills?: StudentSkill[];
  reviewsReceived?: Review[];
  completedAsExecutor?: number;
  createdTasks?: number;
}

export interface Skill {
  id: number;
  name: string;
  description?: string;
}

export interface StudentSkill {
  id: number;
  skillId: number;
  skill: Skill;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
}

export interface TaskStatus {
  id: number;
  name: TaskStatusName;
}

export type TaskStatusName =
  | 'draft'
  | 'published'
  | 'executor_chosen'
  | 'in_progress'
  | 'on_review'
  | 'completed';

export const TASK_STATUS_LABELS: Record<TaskStatusName, string> = {
  draft: 'Черновик',
  published: 'Опубликована',
  executor_chosen: 'Исполнитель выбран',
  in_progress: 'В работе',
  on_review: 'На проверке',
  completed: 'Выполнена',
};

export const TASK_STATUS_COLORS: Record<TaskStatusName, string> = {
  draft: 'bg-gray-100 text-gray-700',
  published: 'bg-blue-100 text-blue-700',
  executor_chosen: 'bg-purple-100 text-purple-700',
  in_progress: 'bg-yellow-100 text-yellow-700',
  on_review: 'bg-orange-100 text-orange-700',
  completed: 'bg-green-100 text-green-700',
};

export interface TaskSkill {
  id: number;
  skillId: number;
  skill: Skill;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  deadline: string;
  createdAt: string;
  updatedAt?: string;
  deleted: boolean;
  categoryId: number;
  taskStatusId: number;
  customerStudentId: number;
  executorStudentId?: number;
  taskStatus: TaskStatus;
  category: Category;
  skills: TaskSkill[];
  customer: Pick<Student, 'id' | 'firstName' | 'lastName'>;
  executor?: Pick<Student, 'id' | 'firstName' | 'lastName'>;
  _count?: { responses: number; comments: number };
  review?: Review;
  responses?: Response[];
}

export type ResponseStatusName = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

export interface ResponseStatus {
  id: number;
  name: ResponseStatusName;
}

export interface Response {
  id: number;
  taskId: number;
  responderStudentId: number;
  commentText: string;
  createdAt: string;
  status: ResponseStatus;
  responder: Pick<Student, 'id' | 'firstName' | 'lastName'> & {
    skills?: StudentSkill[];
    reviewsReceived?: { rating: number }[];
  };
}

export interface Comment {
  id: number;
  taskId: number;
  commentText: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt?: string;
  deleted: boolean;
  parentCommentId?: number;
  author: Pick<Student, 'id' | 'firstName' | 'lastName'>;
  replies?: Comment[];
}

export interface Review {
  id: number;
  taskId: number;
  reviewerStudentId: number;
  reviewedStudentId: number;
  rating: number;
  reviewText?: string;
  createdAt: string;
  reviewer?: Pick<Student, 'id' | 'firstName' | 'lastName'>;
  task?: Pick<Task, 'id' | 'title'>;
}
