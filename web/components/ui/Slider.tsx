"use client";

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  accent?: string;
  id: string;
  disabled?: boolean;
}

export function Slider({ label, value, min, max, onChange, accent = "var(--accent)", id, disabled }: Props) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="flex items-center justify-between text-xs uppercase tracking-wide text-muted">
        <span>{label}</span>
        <span className="mono text-sm font-semibold text-ink">{value}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="cs-range w-full"
        style={{
          background: `linear-gradient(to right, ${accent} ${pct}%, var(--surface-3) ${pct}%)`,
        }}
      />
    </div>
  );
}
