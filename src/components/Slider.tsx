interface SliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (value: number) => void;
}

export function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}: SliderProps) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <div className="slider-row">
      <div className="slider-meta">
        <label htmlFor={id} className="slider-label">
          {label}
        </label>
        <span className="slider-value">{displayValue}</span>
      </div>
      <div className="slider-track-wrap">
        <div
          className="slider-fill"
          style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
        />
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="slider-input"
        />
      </div>
    </div>
  );
}
