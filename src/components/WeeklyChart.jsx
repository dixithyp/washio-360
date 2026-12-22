// "Last 7 days" bar chart: new customers per day (one bar per day, oldest → today).
// Single series in Electric Blue, hover/focus tooltip on every bar, value labels only on
// today and the busiest day, and a hidden table for screen readers.
import { BarChart3 } from 'lucide-react'
import DropIcon from './ui/DropIcon'
import Alert from './ui/Alert'

const sameDay = (a, b) => a.toDateString() === b.toDateString()

// Round the axis top up to a friendly number with 4 even steps (e.g. 0, 2, 4, 6, 8)
function niceScale(max) {
  const step = Math.max(1, Math.ceil(max / 4))
  return { top: step * 4, ticks: [0, step, step * 2, step * 3, step * 4] }
}

export default function WeeklyChart({ days, loading, error }) {
  const today = new Date()
  const total = days.reduce((sum, d) => sum + d.count, 0)
  const max = Math.max(0, ...days.map((d) => d.count))
  const { top, ticks } = niceScale(max)
  const peakIndex = max > 0 ? days.findIndex((d) => d.count === max) : -1

  return (
    <div className="card flex flex-col p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <DropIcon icon={BarChart3} size="sm" />
          <div>
            <h2 className="text-base font-bold">Last 7 days</h2>
            <p className="text-sm text-slate-500">New customers per day</p>
          </div>
        </div>
        {!loading && !error && (
          <div className="text-right">
            <p className="font-display text-2xl font-bold text-navy-900 tabular-nums">{total.toLocaleString('en-IN')}</p>
            <p className="text-xs text-slate-500">this week</p>
          </div>
        )}
      </div>

      {error ? (
        <div className="mt-5"><Alert>{error}</Alert></div>
      ) : loading ? (
        <div className="mt-4 flex h-44 items-end gap-2 pl-8" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex-1 animate-pulse rounded-t-[4px] bg-slate-100" style={{ height: `${30 + ((i * 37) % 60)}%` }} />
          ))}
        </div>
      ) : (
        <>
          <div className="mt-4 flex h-44 gap-2" aria-hidden="true">
            {/* Y axis labels */}
            <div className="relative w-6 shrink-0 text-right text-[11px] text-slate-400 tabular-nums">
              {ticks.map((t) => (
                <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `calc(${(t / top) * 100}% * 0.86 + 14%)` }}>
                  {t}
                </span>
              ))}
            </div>

            {/* Plot: gridlines + bars + day labels */}
            <div className="relative flex-1">
              <div className="absolute inset-x-0 top-0 bottom-[14%]">
                {ticks.map((t) => (
                  <div
                    key={t}
                    className={`absolute inset-x-0 ${t === 0 ? 'border-t border-slate-300' : 'border-t border-dashed border-line'}`}
                    style={{ bottom: `${(t / top) * 100}%` }}
                  />
                ))}
              </div>

              <div className="absolute inset-0 flex gap-1.5 sm:gap-2.5">
                {days.map((d, i) => {
                  const isToday = sameDay(d.date, today)
                  const heightPct = (d.count / top) * 100
                  const showValue = isToday || i === peakIndex
                  const dayLabel = d.date.toLocaleDateString('en-IN', { weekday: 'short' })
                  const fullLabel = d.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })
                  const tipAlign = i === 0 ? 'left-0' : i === days.length - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                  return (
                    <div
                      key={d.date.toISOString()}
                      tabIndex={0}
                      aria-label={`${fullLabel}: ${d.count} new customers`}
                      className="group relative flex min-w-0 flex-1 flex-col outline-none"
                    >
                      {/* bar area (86% of height), anchored to the baseline */}
                      <div className="relative flex h-[86%] flex-col justify-end">
                        {showValue && (
                          <span className="mb-1 text-center text-xs font-semibold text-navy-800 tabular-nums">{d.count}</span>
                        )}
                        <div
                          className="w-full rounded-t-[4px] bg-brand-500 transition-colors duration-150 group-hover:bg-brand-600 group-focus-visible:bg-brand-600"
                          style={{ height: d.count > 0 ? `max(${heightPct}%, 3px)` : '0px' }}
                        />
                        {/* Tooltip */}
                        <div
                          className={`pointer-events-none absolute bottom-full z-10 mb-2 hidden whitespace-nowrap rounded-lg bg-navy-900 px-3 py-2 text-xs text-white shadow-lift group-hover:block group-focus-visible:block ${tipAlign}`}
                        >
                          <p className="font-semibold">{fullLabel}</p>
                          <p className="text-brand-200">
                            {d.count} new customer{d.count === 1 ? '' : 's'}
                          </p>
                        </div>
                      </div>
                      {/* day label */}
                      <div className="flex h-[14%] items-end justify-center">
                        <span className={`truncate text-[11px] ${isToday ? 'font-semibold text-navy-900' : 'text-slate-500'}`}>
                          {isToday ? (
                            <>
                              {/* "Today" needs more room than a narrow phone column has */}
                              <span className="hidden sm:inline">Today</span>
                              <span className="sm:hidden">{dayLabel}</span>
                            </>
                          ) : (
                            dayLabel
                          )}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {total === 0 && <p className="mt-3 text-center text-sm text-slate-500">No new customers in the last 7 days.</p>}

          {/* Same numbers as a table, for screen readers (wrapped: a table ignores sr-only's 1px width) */}
          <div className="sr-only">
          <table>
            <caption>New customers per day, last 7 days</caption>
            <thead>
              <tr><th scope="col">Day</th><th scope="col">New customers</th></tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.date.toISOString()}>
                  <td>{d.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</td>
                  <td>{d.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      )}
    </div>
  )
}
