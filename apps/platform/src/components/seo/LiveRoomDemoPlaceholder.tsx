// Mirrors LiveRoomDemo's geometry so the deferred demo does not shift the page.
export function LiveRoomDemoPlaceholder() {
  return (
    <div aria-hidden="true">
      {/* Padding belongs inside the container so both grids switch to
          two columns at the same width, including on portrait tablets. */}
      <div className="border-theme bg-theme @container overflow-hidden rounded-2xl border shadow-2xl">
        <div className="border-theme bg-theme-surface h-11 border-b sm:h-12" />
        <div className="grid min-w-0 gap-4 p-3 sm:p-4 @3xl:grid-cols-5 @3xl:gap-5">
          <div className="flex min-w-0 flex-col gap-4 @3xl:col-span-3">
            <div className="aspect-video w-full rounded-2xl bg-black @3xl:aspect-[6/5]" />
            <div className="h-13.5" />
          </div>
          <div className="border-theme bg-theme-surface h-115 rounded-2xl border sm:h-134 @3xl:col-span-2 @3xl:h-auto" />
        </div>
      </div>
      <div className="mt-3 h-11" />
    </div>
  );
}
