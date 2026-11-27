import type { FontScale } from '../types';

interface FontScaleSwitcherProps {
  value: FontScale;
  onChange: (scale: FontScale) => void;
}

export function FontScaleSwitcher({ value, onChange }: FontScaleSwitcherProps) {
  return (
    <div
      className="inline-flex items-center gap-1.5 p-1 rounded-xl border-2 border-[#8FB5AF] bg-[#EDF5F3] shrink-0"
      role="group"
      aria-label="Масштаб шрифта для слабовидящих"
    >
      <button
        type="button"
        onClick={() => onChange('normal')}
        aria-pressed={value === 'normal'}
        title="Стандартный размер шрифта (А)"
        className={`px-3 py-1.5 rounded-lg text-[15px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
          value === 'normal'
            ? 'bg-[#0F766E] text-white shadow-xs'
            : 'text-[#132A27] hover:bg-white'
        }`}
      >
        А
      </button>

      <button
        type="button"
        onClick={() => onChange('larger')}
        aria-pressed={value === 'larger'}
        title="Крупный шрифт (А+)"
        className={`px-3 py-1.5 rounded-lg text-[17px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
          value === 'larger'
            ? 'bg-[#0F766E] text-white shadow-xs'
            : 'text-[#132A27] hover:bg-white'
        }`}
      >
        А+
      </button>

      <button
        type="button"
        onClick={() => onChange('max')}
        aria-pressed={value === 'max'}
        title="Максимальный шрифт (А++ / Амакс)"
        className={`px-3 py-1.5 rounded-lg text-[19px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
          value === 'max'
            ? 'bg-[#0F766E] text-white shadow-xs'
            : 'text-[#132A27] hover:bg-white'
        }`}
      >
        А++
      </button>
    </div>
  );
}
