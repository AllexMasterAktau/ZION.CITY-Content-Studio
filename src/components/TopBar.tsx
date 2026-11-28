import { PenSquare } from 'lucide-react';
import type { FontScale, UserSession, WorkspaceSection } from '../types';
import { FontScaleSwitcher } from './FontScaleSwitcher';

interface TopBarProps {
  session: UserSession;
  activeSection: WorkspaceSection;
  fontScale: FontScale;
  onSelectSection: (section: WorkspaceSection) => void;
  onChangeFontScale: (scale: FontScale) => void;
  onOpenNewPost: () => void;
}

export function TopBar({
  session,
  activeSection,
  fontScale,
  onSelectSection,
  onChangeFontScale,
  onOpenNewPost,
}: TopBarProps) {
  const allNavItems: { id: WorkspaceSection; label: string; adminOnly?: boolean }[] = [
    { id: 'studio', label: 'Студия' },
    { id: 'saved', label: 'Сохранённые' },
    { id: 'knowledge', label: 'База знаний', adminOnly: true },
  ];

  const navItems = allNavItems.filter((item) => !item.adminOnly || session.isAdmin);

  return (
    <header className="sticky top-0 z-30 bg-white border-b-2 border-[#C8DCD8]">
      <div className="max-w-[1600px] mx-auto min-h-[82px] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <a
          href="#studio"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('studio');
          }}
          className="min-w-0 max-w-full flex items-center gap-3 bg-[#FAFDFC] border-2 border-[#B5D0CB] hover:border-[#0F766E] rounded-xl px-3.5 py-2 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E]"
        >
          <img
            src="/assets/aistudio/ZIONCITY_logo_80c2007b.png"
            alt="Логотип ZION.CITY"
            className="w-10 h-10 object-contain rounded-lg bg-[#FAFDFC] p-0.5 shadow-xs shrink-0"
          />
          <span className="font-display text-[1.0625rem] font-bold tracking-tight text-[#0B1F1C] leading-tight">
            Студия создания контента <br />
            <span className="text-[#0A5C55] font-extrabold">ZION.CITY</span>
          </span>
        </a>

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 min-w-0" aria-label="Разделы студии">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative min-w-0 py-2 px-1 text-[1.0625rem] font-semibold leading-snug text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-xs border-b-[3px] ${
                  isActive
                    ? 'text-[#0A5C55] border-[#0F766E]'
                    : 'text-[#1E3532] hover:text-[#0B1F1C] border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4 min-w-0">
          <FontScaleSwitcher value={fontScale} onChange={onChangeFontScale} />

          <button
            type="button"
            onClick={onOpenNewPost}
            className="min-w-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5B54] text-white text-[1.0625rem] font-semibold leading-snug text-center whitespace-normal px-5 py-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
          >
            <PenSquare className="w-5 h-5 shrink-0" />
            <span>Создать пост</span>
          </button>
        </div>
      </div>
    </header>
  );
}
