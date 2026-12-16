import { computed, type ComputedRef, type Ref } from 'vue'
import type { ChartData, ChartOptions } from 'chart.js'
import type { FinanceMonthDto, FinanceTrendDto } from '../types/dashboard.types'
import { formatInr, formatMonthLabel, sumMonths } from '../utils/dashboardCalculations'

export interface RevenueChart {
  chartData: ComputedRef<ChartData<'bar'> | null>
  chartOptions: ComputedRef<ChartOptions<'bar'>>
  /** Sum of every value in every series */
  total: ComputedRef<number>
  /** Text equivalent of the chart for assistive technology */
  summary: ComputedRef<string>
}

const cssVar = (name: string, fallback: string): string =>
  (typeof document !== 'undefined' &&
    getComputedStyle(document.documentElement).getPropertyValue(name).trim()) ||
  fallback

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

function buildOptions(): ChartOptions<'bar'> {
  const textMuted = cssVar('--color-neutral-text-muted', '#6B7280')
  const divider = cssVar('--color-neutral-divider', '#E5E7EB')
  return {
    maintainAspectRatio: false,
    animation: prefersReducedMotion() ? false : undefined,
    plugins: {
      tooltip: {
        mode: 'index',
        intersect: false,
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${formatInr(Number(ctx.parsed.y))}`,
        },
      },
      legend: { labels: { color: cssVar('--color-neutral-text', '#1F2937'), usePointStyle: true } },
    },
    scales: {
      x: { stacked: true, ticks: { color: textMuted }, grid: { color: divider } },
      y: {
        stacked: true,
        ticks: { color: textMuted, callback: (value) => formatInr(Number(value)) },
        grid: { color: divider },
      },
    },
  }
}

function buildSummary(list: FinanceMonthDto[], total: number): string {
  if (!list.length) return 'Financial Stream: no data.'
  const first = formatMonthLabel(list[0]!.month)
  const last = formatMonthLabel(list[list.length - 1]!.month)
  return (
    `Financial Stream, ${first} to ${last}. ` +
    `Contributions ${formatInr(sumMonths(list, 'contributions'))}, ` +
    `sponsorships ${formatInr(sumMonths(list, 'sponsorships'))}, ` +
    `event expenses ${formatInr(sumMonths(list, 'eventExpenses'))}. ` +
    `Total ${formatInr(total)}.`
  )
}

/** Builds the Financial Stream chart from `FinanceTrendDto`; nothing here is hardcoded data */
export function useRevenueChart(trend: Ref<FinanceTrendDto | null>): RevenueChart {
  const months = computed(() => trend.value?.months ?? [])

  const total = computed(
    () =>
      sumMonths(months.value, 'contributions') +
      sumMonths(months.value, 'sponsorships') +
      sumMonths(months.value, 'eventExpenses'),
  )

  const chartData = computed<ChartData<'bar'> | null>(() => {
    if (!trend.value) return null
    const series = [
      {
        label: 'Contributions',
        key: 'contributions',
        color: cssVar('--color-brand-primary', '#4457A5'),
      },
      {
        label: 'Sponsorships',
        key: 'sponsorships',
        color: cssVar('--color-brand-secondary', '#74C7F0'),
      },
      {
        label: 'Event expenses',
        key: 'eventExpenses',
        color: cssVar('--color-semantic-warning', '#B45309'),
      },
    ] as const
    return {
      labels: months.value.map((m) => formatMonthLabel(m.month)),
      datasets: series.map(({ label, key, color }) => ({
        type: 'bar' as const,
        label,
        backgroundColor: color,
        borderColor: cssVar('--color-neutral-surface', '#FFFFFF'),
        borderWidth: 1,
        data: months.value.map((m) => m[key]),
      })),
    }
  })

  const chartOptions = computed(buildOptions)

  const summary = computed(() => buildSummary(months.value, total.value))

  return { chartData, chartOptions, total, summary }
}
