import type { ButtonHTMLAttributes, ReactNode } from "react";

export function IconButton({ label, children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return <button type="button" aria-label={label} title={label} className={`icon-button ${className}`} {...props}>{children}</button>;
}
export function SectionHeading({ icon, children, action }: { icon?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return <div className="section-heading"><div className="section-label">{icon}<h2>{children}</h2></div>{action}</div>;
}
export function StatusBadge({ children }: { children: ReactNode }) {
  return <span className="status-badge">{children}</span>;
}
export function Toggle({ checked, onChange, label, description, icon }: { checked: boolean; onChange: (value: boolean) => void; label: string; description: string; icon: ReactNode }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} title={description} onClick={() => onChange(!checked)} className="layer-toggle"><span className="layer-label">{icon}<span>{label}</span></span><span aria-hidden="true" className={`switch-track ${checked ? "on" : ""}`}><span/></span></button>;
}
export function RangeField({ label, value, min, max, step, suffix, onChange }: { label: string; value: number; min: number; max: number; step: number; suffix: string; onChange: (value: number) => void }) {
  const progress = (value - min) / (max - min) * 100;
  return <label className="range-field"><span className="range-label"><span>{label}</span><output>{value.toFixed(step < 1 ? 1 : 0)} <small>{suffix}</small></output></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} style={{ background: `linear-gradient(90deg, var(--cyan) 0%, var(--cyan) ${progress}%, var(--line-strong) ${progress}%, var(--line-strong) 100%)` }}/><span className="range-endpoints"><span>{min} {suffix}</span><span>{max} {suffix}</span></span></label>;
}
