import Icon from './Icon';

// Selector de idioma de VoxReady: interruptor segmentado con un indicador que se desliza
// hacia el idioma activo. Reemplaza al <select> nativo en el login y en la barra superior.
export default function LanguageSwitch({ value, options, labels = {}, onChange, disabled = false, title, ariaLabel }) {
  const index = Math.max(0, options.indexOf(value));

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel || 'Idioma / Language'}
      title={title}
      className={`relative inline-flex h-9 items-center rounded-full border border-line bg-subtle p-1 ${
        disabled ? 'opacity-60 cursor-not-allowed' : ''
      }`}
    >
      {/* Indicador del idioma activo */}
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 left-1 rounded-full bg-surface shadow-soft ring-1 ring-line transition-transform duration-300 ease-out"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((code) => {
        const active = code === value;
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={labels[code] || code}
            title={labels[code] || code}
            disabled={disabled}
            onClick={() => !active && onChange?.(code)}
            className={`relative z-10 flex h-7 w-10 items-center justify-center gap-1 rounded-full text-[11px] font-semibold tracking-wider transition-colors ${
              active ? 'text-accent' : 'text-muted hover:text-ink'
            } ${disabled ? 'cursor-not-allowed' : ''}`}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
      {disabled && (
        <span className="absolute -top-1.5 -right-1.5 z-20 flex h-4 w-4 items-center justify-center rounded-full border border-line bg-surface text-muted">
          <Icon name="lock" size={9} />
        </span>
      )}
    </div>
  );
}
