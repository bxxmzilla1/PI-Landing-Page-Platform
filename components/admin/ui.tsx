import type { ButtonHTMLAttributes, InputHTMLAttributes, LabelHTMLAttributes, ReactNode } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="m-0 text-[26px] font-extrabold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cx("rounded-[14px] border border-line bg-white p-5", className)}>{children}</section>;
}

export function Label(props: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label {...props} className={cx("text-[13px] font-bold text-body", props.className)} />;
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cx(
        "h-11 rounded-[10px] border-[1.5px] border-field px-3 text-[15px] text-ink outline-none focus:border-main",
        props.className,
      )}
    />
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" };

export function Button({ variant = "primary", className, ...rest }: BtnProps) {
  const styles = {
    primary: "admin-btn h-11 rounded-[10px] border-0 bg-primary px-[18px] text-sm font-extrabold text-white shadow-[0_3px_0_var(--c-dark)]",
    secondary: "h-11 rounded-[10px] border-[1.5px] border-line bg-white px-4 text-sm font-bold text-ink hover:bg-canvas",
    danger: "h-[34px] rounded-lg border-[1.5px] border-[#FECACA] bg-white px-3 text-[13px] font-bold text-[#B91C1C] hover:bg-[#FEF2F2]",
  }[variant];
  return <button type="button" {...rest} className={cx(styles, "disabled:cursor-not-allowed disabled:opacity-45", className)} />;
}

export function StatusMsg({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return (
    <span role="status" className={cx("text-sm font-bold", msg.ok ? "text-[#15803D]" : "text-[#B91C1C]")}>
      {msg.text}
    </span>
  );
}

export function StatusPill({ status }: { status: "qualified" | "disqualified" }) {
  const q = status === "qualified";
  return (
    <span className={cx("whitespace-nowrap rounded-full px-[9px] py-1 text-xs font-bold", q ? "bg-[#DCFCE7] text-[#15803D]" : "bg-[#F1F5F9] text-[#475569]")}>
      {q ? "Qualified" : "Disqualified"}
    </span>
  );
}

export const th = "px-2 py-3 text-left text-xs font-bold uppercase tracking-[.04em] text-muted";
export const td = "px-2 py-3";
