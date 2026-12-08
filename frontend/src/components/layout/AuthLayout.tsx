import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Brand } from "@/components/Brand";

export function AuthLayout({
  eyebrow,
  headline,
  description,
  steps,
  children,
  footer,
  mobileAction,
}: {
  eyebrow: string;
  headline: ReactNode;
  description: string;
  steps: string[];
  children: ReactNode;
  footer?: ReactNode;
  mobileAction?: { label: string; to: string };
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-muted/50 p-10 lg:flex xl:p-14">
        <div className="pointer-events-none absolute -right-32 top-1/4 size-96 rounded-full bg-primary/[0.07] blur-3xl" />
        <div className="relative">
          <Brand />
        </div>
        <div className="relative max-w-lg">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
          <h1 className="mt-5 font-serif text-4xl leading-[1.08] tracking-tight xl:text-5xl">{headline}</h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground">{description}</p>
        </div>
        <div className="relative">
          <div className="grid grid-cols-3 gap-4 border-t border-border pt-6">
            {steps.map((step, index) => (
              <div key={step}>
                <span className="font-mono text-xs text-muted-foreground">0{index + 1}</span>
                <p className="mt-2 text-sm font-medium leading-snug">{step}</p>
              </div>
            ))}
          </div>
          {footer ? <div className="mt-8 text-sm text-muted-foreground">{footer}</div> : null}
        </div>
      </section>

      <main className="flex min-h-screen flex-col">
        <div className="flex h-16 items-center justify-between px-5 lg:hidden">
          <Brand />
          {mobileAction ? (
            <Link to={mobileAction.to} className="text-sm font-medium text-primary">
              {mobileAction.label}
            </Link>
          ) : null}
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:py-12">
          <div className="w-full max-w-lg">{children}</div>
        </div>
      </main>
    </div>
  );
}
