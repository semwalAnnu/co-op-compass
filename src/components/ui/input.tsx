import * as React from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "w-full rounded-md border border-line bg-surface px-2.5 text-sm text-ink shadow-card placeholder:text-ink-faint transition-[border-color,box-shadow] duration-150 hover:border-line-strong focus-visible:border-meridian focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-meridian/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger aria-invalid:ring-danger/20";

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return <input type={type} className={cn(fieldClass, "h-8", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(fieldClass, "min-h-24 py-2 leading-relaxed", className)} {...props} />;
}
