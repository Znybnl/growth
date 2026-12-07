import type { ReactNode } from "react";

import { LoadingSkeleton } from "@/components/ui/workspace";

export function DataSkeletonStatus({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="min-w-0 space-y-6 [&_*]:motion-reduce:animate-none">
        {children}
      </div>
    </div>
  );
}

export function MetricSkeletons({ count, className }: { count: number; className: string }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="okado-card okado-metric-card min-w-0">
          <LoadingSkeleton className="h-3 w-24 max-w-full" />
          <LoadingSkeleton className="mt-3 h-7 w-12 max-w-full" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonRows({ count = 3 }: { count?: number }) {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="grid min-h-14 grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-center gap-4 px-3 py-3 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <div className="space-y-2">
            <LoadingSkeleton className="h-4 w-32 max-w-full" />
            <LoadingSkeleton className="h-3 w-24 max-w-full" />
          </div>
          <LoadingSkeleton className="h-4 w-20 max-w-full" />
          <LoadingSkeleton className="hidden h-4 w-24 max-w-full md:block" />
          <LoadingSkeleton className="hidden h-4 w-16 max-w-full md:block" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonPanel({ children }: { children: ReactNode }) {
  return (
    <div className="okado-card min-w-0 p-4 sm:p-5">
      <LoadingSkeleton className="h-3 w-24 max-w-full" />
      <LoadingSkeleton className="mt-2 h-6 w-56 max-w-full" />
      <div className="mt-4">{children}</div>
    </div>
  );
}
