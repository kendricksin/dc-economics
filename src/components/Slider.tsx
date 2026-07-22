interface SliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  /** Format the displayed value (defaults to the raw number). */
  format?: (v: number) => string;
  disabled?: boolean;
  onChange: (v: number) => void;
}

/**
 * A labeled range input that shows its current value + unit inline (spec §5).
 * The filled portion of the track is driven by a CSS custom property so the
 * green fill tracks the thumb without JS on every paint.
 */
export function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  format,
  disabled = false,
  onChange,
}: SliderProps) {
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100;
  const shown = format ? format(value) : String(value);

  return (
    <div className="slider">
      <div className="slider__top">
        <label className="slider__label" htmlFor={id}>
          {label}
        </label>
        <span className="slider__value tnum">
          {shown}
          {unit ? <span className="unit">{unit}</span> : null}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={{ ["--pct" as string]: `${pct}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
