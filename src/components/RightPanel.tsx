import { useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import {
  AUDIENCE_FILTERS,
  ORGANIC_KEYWORDS_BY_CATEGORY,
  QUICK_WRITING_TIPS,
  READY_TOPICS,
} from '../constants/knowledgeBase';
import type { AudienceCategory, SocialNetworkId } from '../types';

interface RightPanelProps {
  activeCategory: AudienceCategory;
  onSelectCategory: (category: AudienceCategory) => void;
  onLaunchTopic: (networkId: SocialNetworkId, topic: string) => void;
}

export function RightPanel({
  activeCategory,
  onSelectCategory,
  onLaunchTopic,
}: RightPanelProps) {
  const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null);

  const keywords = ORGANIC_KEYWORDS_BY_CATEGORY[activeCategory];
  const quickTopics = (
    activeCategory === 'all'
      ? READY_TOPICS
      : READY_TOPICS.filter((item) => item.category === activeCategory)
  ).slice(0, 4);

  const handleCopyKeyword = async (kw: string) => {
    try {
      await navigator.clipboard.writeText(kw);
      setCopiedKeyword(kw);
      window.setTimeout(() => setCopiedKeyword(null), 1600);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  return (
    <aside className="w-full space-y-5">
      <section className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-5">
        <h2 className="font-display text-[1.25rem] font-bold text-[#0B1F1C]">
          Фильтр тем
        </h2>
        <p className="mt-1.5 text-[1.0625rem] text-[#1E3532] leading-[1.55]">
          Отфильтруйте идеи и ключевые фразы под нужный запрос аудитории.
        </p>

        <div className="mt-4 space-y-2" role="group" aria-label="Фильтры тем">
          {AUDIENCE_FILTERS.map((filter) => {
            const count =
              filter.id === 'all'
                ? READY_TOPICS.length
                : READY_TOPICS.filter((t) => t.category === filter.id).length;
            const isActive = activeCategory === filter.id;

            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => onSelectCategory(filter.id)}
                className={`w-full min-w-0 flex items-center justify-between gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left text-[1rem] font-bold leading-snug transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E] ${
                  isActive
                    ? 'border-[#0F766E] bg-[#0F766E] text-white'
                    : 'border-[#B5D0CB] bg-[#FAFDFC] text-[#0B1F1C] hover:bg-[#E6F4F1]'
                }`}
              >
                <span className="min-w-0 whitespace-normal break-words">{filter.label}</span>
                <span
                  className={`font-mono-nums shrink-0 ${
                    isActive ? 'text-white' : 'text-[#0A5C55]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-5">
        <h2 className="font-display text-[1.25rem] font-bold text-[#0B1F1C]">
          Быстрые темы
        </h2>
        <p className="mt-1 text-[1.0625rem] text-[#1E3532]">
          Нажмите, чтобы сразу открыть генератор.
        </p>

        <div className="mt-3.5 space-y-2">
          {quickTopics.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onLaunchTopic('telegram', item.title)}
              className="group w-full min-w-0 flex items-start justify-between gap-2.5 rounded-xl border-2 border-[#B5D0CB] bg-[#FAFDFC] hover:bg-[#E6F4F1] hover:border-[#0F766E] p-3.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E]"
            >
              <span className="min-w-0 text-[1rem] font-semibold text-[#0B1F1C] leading-[1.5] whitespace-normal break-words">
                {item.title}
              </span>
              <ArrowUpRight className="w-5 h-5 text-[#0A5C55] shrink-0 mt-0.5" />
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-5">
        <h2 className="font-display text-[1.25rem] font-bold text-[#0B1F1C]">
          Правила стиля
        </h2>
        <div className="mt-3 divide-y-2 divide-[#DCEAE7]">
          {QUICK_WRITING_TIPS.map((tip) => (
            <div key={tip.title} className="py-3 first:pt-0 last:pb-0">
              <h3 className="text-[1.0625rem] font-bold text-[#0B1F1C]">{tip.title}</h3>
              <p className="mt-1 text-[1.0625rem] leading-[1.6] text-[#1E3532]">{tip.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-5">
        <h2 className="font-display text-[1.25rem] font-bold text-[#0B1F1C]">
          Органичные ключи
        </h2>
        <p className="mt-1 text-[1.0625rem] text-[#1E3532]">
          Нажмите на фразу, чтобы скопировать.
        </p>

        <ul className="mt-3.5 space-y-2">
          {keywords.map((kw) => {
            const isCopied = copiedKeyword === kw;
            return (
              <li key={kw}>
                <button
                  type="button"
                  onClick={() => handleCopyKeyword(kw)}
                  className="w-full min-w-0 flex items-center justify-between gap-2.5 rounded-xl border-2 border-[#B5D0CB] bg-[#FAFDFC] hover:bg-[#E6F4F1] hover:border-[#0F766E] px-3.5 py-2.5 text-left text-[1rem] font-semibold leading-snug text-[#0B1F1C] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E]"
                >
                  <span className="min-w-0 whitespace-normal break-words">{kw}</span>
                  {isCopied ? (
                    <span className="inline-flex items-center gap-1 text-[#0A5C55] font-bold shrink-0">
                      <Check className="w-5 h-5 shrink-0" />
                      <span>Скопировано</span>
                    </span>
                  ) : (
                    <Copy className="w-5 h-5 text-[#1E3532] shrink-0" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </aside>
  );
}
