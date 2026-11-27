import { BookOpen, Bookmark, LayoutGrid, LogOut, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import type { UserSession, WorkspaceSection } from '../types';

interface LeftSidebarProps {
  session: UserSession;
  activeSection: WorkspaceSection;
  savedCount: number;
  onSelectSection: (section: WorkspaceSection) => void;
  onSwitchAccount: () => void;
}

export function LeftSidebar({
  session,
  activeSection,
  savedCount,
  onSelectSection,
  onSwitchAccount,
}: LeftSidebarProps) {
  const navLinks: {
    id: WorkspaceSection;
    label: string;
    icon: typeof LayoutGrid;
    count?: number;
    adminOnly?: boolean;
  }[] = [
    { id: 'studio', label: 'Соцсети и студия', icon: LayoutGrid },
    { id: 'saved', label: 'Сохранённые посты', icon: Bookmark, count: savedCount },
    { id: 'knowledge', label: 'База знаний Gem-бота', icon: BookOpen, adminOnly: true },
  ];

  const visibleNavLinks = navLinks.filter((item) => !item.adminOnly || session.isAdmin);

  return (
    <aside className="w-full space-y-5">
      <div className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-6">
        <div className="flex items-center gap-2 text-[1.0625rem] font-semibold text-[#0A5C55] mb-1.5">
          {session.channel === 'telegram' ? (
            <MessageCircle className="w-5 h-5 shrink-0" />
          ) : (
            <Phone className="w-5 h-5 shrink-0" />
          )}
          <span>{session.channel === 'telegram' ? 'Профиль Telegram' : 'Профиль WhatsApp'}</span>
        </div>

        <p
          className="font-display text-[1.375rem] font-bold text-[#0B1F1C] break-all leading-snug"
          title={session.normalizedContact}
        >
          {session.normalizedContact}
        </p>

        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <p className="text-[1.0625rem] text-[#1E3532]">
            Участник сообщества ZION.CITY
          </p>
          {session.isAdmin && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#E6F4F1] border border-[#0F766E] px-2 py-0.5 text-[0.875rem] font-bold text-[#0A5C55]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Админ / Создатель</span>
            </span>
          )}
        </div>

        <div className="mt-5 pt-4 border-t-2 border-[#E0ECEA]">
          <button
            type="button"
            onClick={onSwitchAccount}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#7CA69F] bg-[#FAFDFC] hover:bg-[#E6F4F1] text-[#0B1F1C] text-[1.0625rem] font-bold py-2.5 px-4 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E]"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span>Сменить аккаунт</span>
          </button>
        </div>
      </div>

      <nav
        className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-2.5"
        aria-label="Навигация кабинета"
      >
        <ul className="space-y-1.5">
          {visibleNavLinks.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-4 py-3 text-[1.125rem] font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E] ${
                    isActive
                      ? 'bg-[#0F766E] text-white'
                      : 'text-[#132A27] hover:bg-[#E6F4F1]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={`font-mono-nums text-[1.0625rem] shrink-0 ${
                        isActive ? 'text-white' : 'text-[#0A5C55]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
