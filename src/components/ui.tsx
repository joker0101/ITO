"use client";

import { useEffect, type ReactNode } from "react";
import { X, Check, ChevronDown } from "lucide-react";
import { initials, STATUS, type Member } from "@/lib/types";

export function Avatar({ member, size = 32 }: { member?: Member; size?: number }) {
  return <span className="avatar" style={{ width: size, height: size, background: member?.color || "#e3eafa", fontSize: size * .32 }} title={member?.name}>
    {initials(member?.name || "Сотрудник")}
    {member?.avatar && <img src={member.avatar} alt={member.name} onError={e => { e.currentTarget.style.display = "none"; }} />}
  </span>;
}
export function AvatarStack({ members, max = 4, size = 28 }: { members: Member[]; max?: number; size?: number }) {
  return <div className="avatar-stack">{members.slice(0, max).map(m => <Avatar key={m.id} member={m} size={size} />)}{members.length > max && <span className="avatar avatar-more" style={{ width: size, height: size }}>+{members.length - max}</span>}</div>;
}
export function ProjectImage({ src, title }: { src: string; title: string }) {
  // По умолчанию — звезда СЕВЕР: фото не обязательно (ТЗ, 2).
  return <img src={src || "/logo-sever-star.png"} alt={src ? title : `${title} — стандартное изображение`} className={src ? "" : "default-logo"} onError={e => { if (e.currentTarget.src !== "/logo-sever-star.png") { e.currentTarget.src = "/logo-sever-star.png"; e.currentTarget.className = "default-logo"; } }} />;
}
export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] || STATUS.planned;
  return <span className="status-badge" style={{ color: s.color, background: s.bg }}><i style={{ background: s.color }} />{s.label}</span>;
}
export function Modal({ title, subtitle, children, onClose, wide = false }: { title: string; subtitle?: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    const old = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", handler); document.body.style.overflow = old; };
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose} aria-label="Закрыть"><X size={20} /></button></div>{children}</section></div>;
}
export function Select({ value, onChange, options, className = "", label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string; label?: string }) {
  return <div className={`select-wrap ${className}`}><select aria-label={label} value={value} onChange={e => onChange(e.target.value)}>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select><ChevronDown size={14} /></div>;
}
export function Empty({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon">{icon}</div><h3>{title}</h3><p>{description}</p>{action}</div>;
}
export function Toast({ message, error = false }: { message: string; error?: boolean }) {
  return <div className={`toast ${error ? "toast-error" : ""}`} role="status"><span>{error ? <X size={17} /> : <Check size={17} />}</span>{message}</div>;
}
