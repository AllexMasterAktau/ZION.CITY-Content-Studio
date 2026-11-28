import type { FontScale } from '../types';

interface FontScaleSwitcherProps {
  value: FontScale;
  onChange: (scale: FontScale) => void;
}

export function FontScaleSwitcher({ value, onChange }: FontScaleSwitcherProps) {
  const currentStep = typeof value === 'number' && value >= -3 && value <= 3 ? value : 0;

  const canDecrease = currentStep > -3;
  const canIncrease = currentStep < 3;

  const formatStepLabel = (step: number) => {
    if (step > 0) return `+${step}`;
    if (step < 0) return `${step}`;
    return '0';
  };

  return (
    <div
      className="inline-flex items-center gap-1.5 p-1 rounded-xl border-2 border-[#8FB5AF] bg-[#EDF5F3] shrink-0 max-w-full"
      role="group"
      aria-label="Масштаб шрифта"
    >
      <button
        type="button"
        disabled={!canDecrease}
        onClick={() => {
          if (canDecrease) onChange(currentStep - 1);
        }}
        aria-label="Уменьшить шрифт (-)"
        title={`Уменьшить шрифт (текущий шаг: ${formatStepLabel(currentStep)})`}
        className={`min-w-[36px] inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-[14px] font-bold leading-none transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
          currentStep < 0 ? 'bg-[#0F766E] text-white shadow-xs' : 'text-[#132A27] hover:bg-white'
        }`}
      >
        -
      </button>

      <button
        type="button"
        onClick={() => onChange(0)}
        aria-label="Сбросить размер шрифта в стандартный (А)"
        title={`Стандартный размер шрифта (0). Текущий шаг: ${formatStepLabel(currentStep)}`}
        className={`min-w-[40px] inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-[15px] font-bold leading-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
          currentStep === 0 ? 'bg-[#0F766E] text-white shadow-xs' : 'text-[#132A27] hover:bg-white'
        }`}
      >
        <span>А</span>
        <span className="text-[11px] font-mono-nums opacity-95">({formatStepLabel(currentStep)})</span>
      </button>

      <button
        type="button"
        disabled={!canIncrease}
        onClick={() => {
          if (canIncrease) onChange(currentStep + 1);
        }}
        aria-label="Увеличить шрифт (+)"
        title={`Увеличить шрифт (текущий шаг: ${formatStepLabel(currentStep)})`}
        className={`min-w-[36px] inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-[16px] font-bold leading-none transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
          currentStep > 0 ? 'bg-[#0F766E] text-white shadow-xs' : 'text-[#132A27] hover:bg-white'
        }`}
      >
        +
      </button>
    </div>
  );
}
