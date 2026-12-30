import { Check } from 'lucide-react';

interface IosToggleProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  size?: 'sm' | 'md';
  tone?: 'dark' | 'light';
}

export function IosToggle({
  checked,
  onChange,
  label,
  size = 'md',
  tone = 'light',
}: IosToggleProps) {
  const dims =
    size === 'sm'
      ? { track: 'w-11 h-6', knob: 'w-4.5 h-4.5', shift: checked ? 'translate-x-[21px]' : 'translate-x-[3px]' }
      : { track: 'w-14 h-8', knob: 'w-6 h-6', shift: checked ? 'translate-x-[27px]' : 'translate-x-[4px]' };

  const inactiveBg =
    tone === 'dark'
      ? 'bg-white/22 hover:bg-white/30'
      : 'bg-slate-300/80 hover:bg-slate-300 dark:bg-white/18 dark:hover:bg-white/26';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${dims.track} ${
        checked ? 'bg-[#34C759]' : inactiveBg
      }`}
    >
      <span
        className={`pointer-events-none flex items-center justify-center rounded-full bg-white shadow-[0_2px_6px_rgba(15,23,42,0.22)] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${dims.knob} ${dims.shift}`}
      >
        {checked && (
          <Check
            className={size === 'sm' ? 'w-2.5 h-2.5 text-[#34C759]' : 'w-3.5 h-3.5 text-[#34C759]'}
            strokeWidth={3}
          />
        )}
      </span>
    </button>
  );
}
