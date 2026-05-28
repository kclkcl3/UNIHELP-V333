'use client';
import { useState } from 'react';
import { Skill } from '@/types';
import { X, Plus } from 'lucide-react';

interface Props {
  allSkills: Skill[];
  selected: number[];
  onChange: (ids: number[]) => void;
  onCreateSkill?: (name: string) => Promise<Skill>;
}

export default function SkillSelector({ allSkills, selected, onChange, onCreateSkill }: Props) {
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const filtered = allSkills.filter(
    s => s.name.toLowerCase().includes(query.toLowerCase()) && !selected.includes(s.id)
  );

  const toggle = (id: number) => {
    onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]);
  };

  const handleCreate = async () => {
    if (!onCreateSkill || !query.trim()) return;
    setCreating(true);
    try {
      const skill = await onCreateSkill(query.trim());
      onChange([...selected, skill.id]);
      setQuery('');
    } finally {
      setCreating(false);
    }
  };

  const selectedSkills = allSkills.filter(s => selected.includes(s.id));

  return (
    <div className="space-y-2">
      {/* Selected chips */}
      {selectedSkills.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selectedSkills.map(s => (
            <span key={s.id} className="badge bg-indigo-100 text-indigo-700 flex items-center gap-1">
              {s.name}
              <button onClick={() => toggle(s.id)} className="hover:text-red-500">
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search */}
      <input
        className="input text-sm"
        placeholder="Поиск навыка..."
        value={query}
        onChange={e => setQuery(e.target.value)}
      />

      {/* Dropdown */}
      {query && (
        <div className="border border-slate-200 rounded-lg bg-white max-h-48 overflow-y-auto shadow-sm">
          {filtered.map(s => (
            <button
              key={s.id}
              type="button"
              onClick={() => { toggle(s.id); setQuery(''); }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 transition-colors"
            >
              {s.name}
            </button>
          ))}
          {filtered.length === 0 && onCreateSkill && (
            <button
              type="button"
              onClick={handleCreate}
              disabled={creating}
              className="w-full text-left px-3 py-2 text-sm text-indigo-600 hover:bg-indigo-50 flex items-center gap-2"
            >
              <Plus size={14} />
              {creating ? 'Создаём...' : `Добавить «${query}»`}
            </button>
          )}
          {filtered.length === 0 && !onCreateSkill && (
            <p className="px-3 py-2 text-sm text-slate-400">Ничего не найдено</p>
          )}
        </div>
      )}
    </div>
  );
}
