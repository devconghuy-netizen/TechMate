function Pulse({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-gray-200 ${className}`} />;
}

export function SkeletonProductCard() {
  return (
    <div className="rounded-xl bg-white p-4 shadow">
      <Pulse className="h-44 w-full rounded-lg" />
      <Pulse className="mt-3 h-5 w-3/4" />
      <Pulse className="mt-2 h-4 w-1/2" />
      <Pulse className="mt-2 h-5 w-1/3" />
    </div>
  );
}

export function SkeletonProductGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonProductCard key={i} />
      ))}
    </div>
  );
}

// widths[j] controls the width of each cell in a row
export function SkeletonTableRows({
  rows = 5,
  cellWidths = ["w-3/4", "w-1/2", "w-2/3", "w-1/2", "w-1/3"],
}: {
  rows?: number;
  cellWidths?: string[];
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="border-b last:border-b-0">
          {cellWidths.map((w, j) => (
            <td key={j} className="p-4">
              <Pulse className={`h-4 ${w}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function SkeletonOrderCard() {
  return (
    <div className="rounded-xl bg-white p-4 shadow">
      <div className="flex gap-4">
        <Pulse className="h-20 w-20 shrink-0 rounded-lg" />
        <div className="flex-1 space-y-2">
          <div className="flex justify-between">
            <Pulse className="h-5 w-1/2" />
            <Pulse className="h-5 w-20 rounded-full" />
          </div>
          <Pulse className="h-4 w-1/4" />
          <Pulse className="h-4 w-1/3" />
          <div className="flex gap-2 pt-1">
            <Pulse className="h-8 w-20 rounded-lg" />
            <Pulse className="h-8 w-20 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SkeletonConversationRow() {
  return (
    <div className="flex items-center gap-3 p-3">
      <Pulse className="h-10 w-10 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Pulse className="h-4 w-1/2" />
        <Pulse className="h-3 w-3/4" />
      </div>
    </div>
  );
}

export function SkeletonNotificationRow() {
  return (
    <div className="flex items-start gap-3 p-4">
      <Pulse className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Pulse className="h-4 w-1/2" />
        <Pulse className="h-3 w-3/4" />
        <Pulse className="h-3 w-1/4" />
      </div>
    </div>
  );
}

export function SkeletonStatCards() {
  const colors = ["bg-blue-200", "bg-violet-200", "bg-orange-200", "bg-green-200"];
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {colors.map((c, i) => (
        <div key={i} className={`animate-pulse rounded-2xl p-6 shadow ${c}`}>
          <div className="h-4 w-1/2 rounded bg-white/50" />
          <div className="mt-3 h-10 w-2/3 rounded bg-white/50" />
          <div className="mt-2 h-3 w-3/4 rounded bg-white/50" />
        </div>
      ))}
    </div>
  );
}
