import { LoadingSkeleton } from "@/components/ui/workspace";

export function AccountFieldsSkeleton({ label, fields = 1, action = false }: {
  label: string;
  fields?: number;
  action?: boolean;
}) {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">{label}</span>
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: fields }, (_, index) => (
          <LoadingSkeleton key={index} className="h-12 w-full motion-reduce:animate-none" />
        ))}
      </div>
      {action ? <LoadingSkeleton className="h-11 w-44 max-w-full motion-reduce:animate-none" /> : null}
    </div>
  );
}
