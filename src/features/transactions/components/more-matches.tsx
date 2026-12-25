/** Stands under the drawn matches, and asks for more just before it is scrolled to. */
export function MoreMatches({ onReach }: { onReach: () => void }) {
  function watch(end: HTMLElement | null) {
    if (!end) {
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry!.isIntersecting) {
          onReach()
        }
      },
      { root: end.closest('[data-scroll-viewport]'), rootMargin: '600px' },
    )
    observer.observe(end)
    return () => observer.disconnect()
  }
  return (
    <p ref={watch} className="py-3 text-center text-xs text-muted">
      More matches…
    </p>
  )
}
