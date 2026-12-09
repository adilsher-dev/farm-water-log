import { AlertCircle, Loader2 } from "lucide-react";
import type { ReactNode } from "react";

export const Loading = ({ label = "Loading…" }: { label?: string }) => (
  <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground" role="status">
    <Loader2 className="h-4 w-4 animate-spin" /> {label}
  </div>
);

export const ErrorBanner = ({ message }: { message: string }) => (
  <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{message}</span>
  </div>
);

export const EmptyState = ({ children }: { children: ReactNode }) => (
  <div className="py-12 text-center text-sm text-muted-foreground">{children}</div>
);

export const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="mt-1 text-xs text-destructive">{message}</p> : null;
