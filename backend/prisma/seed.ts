import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Task statuses
  const taskStatuses = ['draft', 'published', 'executor_chosen', 'in_progress', 'on_review', 'completed'];
  for (const name of taskStatuses) {
    await prisma.taskStatus.upsert({ where: { name }, update: {}, create: { name } });
  }

  // Response statuses
  const responseStatuses = ['pending', 'accepted', 'rejected', 'withdrawn'];
  for (const name of responseStatuses) {
    await prisma.responseStatus.upsert({ where: { name }, update: {}, create: { name } });
  }

  // Categories
  const categories = [
    { name: 'Программирование', description: 'Разработка, отладка, код-ревью' },
    { name: 'Дизайн', description: 'Графика, UI/UX, вёрстка' },
    { name: 'Математика', description: 'Решение задач, объяснение тем' },
    { name: 'Языки', description: 'Перевод, репетиторство' },
    { name: 'Видео и медиа', description: 'Монтаж, съёмка, подкасты' },
    { name: 'Написание текстов', description: 'Курсовые, эссе, рефераты' },
    { name: 'Другое', description: 'Прочие задачи' },
  ];
  for (const cat of categories) {
    await prisma.category.upsert({ where: { name: cat.name }, update: {}, create: cat });
  }

  // Skills
  const skills = [
    'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C#', 'Go', 'Rust',
    'React', 'Vue.js', 'Angular', 'Node.js', 'NestJS', 'SQL', 'PostgreSQL',
    'MongoDB', 'Docker', 'Git', 'Linux', 'Figma', 'Canva', 'Photoshop',
    'Illustrator', 'After Effects', 'Premiere Pro', 'Английский язык',
    'Немецкий язык', 'Французский язык', 'Китайский язык', 'Математический анализ',
    'Линейная алгебра', 'Теория вероятностей', 'Статистика', 'Монтаж видео',
    'Написание текстов', 'LaTeX', 'Excel', 'PowerPoint', 'Word',
  ];
  for (const name of skills) {
    await prisma.skill.upsert({ where: { name }, update: {}, create: { name } });
  }

  console.log('Seed completed successfully');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
