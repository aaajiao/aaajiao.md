import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { Work } from './lib/jsonToMarkdown'
import { jsonToMarkdown } from './lib/jsonToMarkdown'
import { buildYearIndex, endYear } from './lib/years'
import { MdTab } from './components/MdTab'
import { SiteHeader } from './components/SiteHeader'
import { useCurrentYear } from './hooks/useCurrentYear'
import { useRoute } from './hooks/useRoute'
import { useTheme } from './hooks/useTheme'

const CurlTab = lazy(() => import('./components/CurlTab').then((m) => ({ default: m.CurlTab })))
const BinTab = lazy(() => import('./components/BinTab').then((m) => ({ default: m.BinTab })))
const SkillTab = lazy(() => import('./components/SkillTab').then((m) => ({ default: m.SkillTab })))

function downloadMarkdown(works: Work[]) {
  const markdown = jsonToMarkdown(works)
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'aaajiao_works.md'
  a.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const [works, setWorks] = useState<Work[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const { theme, toggleTheme } = useTheme()
  const { route, seq, pending, navigate, noteYear } = useRoute()
  const activeTab = route.tab
  const yearIndex = useMemo(() => buildYearIndex(works), [works])

  // A work the archive has; any other `#word` is the `.md` view from the top
  const jumpWork = route.work != null && yearIndex.bySlug.has(route.work) ? route.work : null
  const workIndex = jumpWork !== null ? yearIndex.bySlug.get(jumpWork) : undefined
  const workYear = workIndex !== undefined ? endYear(works[workIndex].year) : null
  const currentYear = useCurrentYear(activeTab === '.md' && works.length > 0, (year) => noteYear(year, workYear))

  // Every navigation without a year or a work starts its view from the top.
  // Those two are scrolled to by Portfolio, once their works are rendered.
  useLayoutEffect(() => {
    if (seq > 0 && route.year === null && jumpWork === null) window.scrollTo(0, 0)
  }, [seq, route.year, jumpWork])

  useEffect(() => {
    fetch('/api/works')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data: Work[]) => {
        data.sort((a, b) => endYear(b.year) - endYear(a.year))
        setWorks(data)
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [attempt])

  const retry = () => {
    setError(null)
    setLoading(true)
    setAttempt((n) => n + 1)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-surface">
        <span className="font-display text-[2rem] font-medium text-foreground animate-pulse-soft">aaajiao</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-screen bg-surface font-display text-[0.9rem]">
        <p className="text-[#B91C1C] dark:text-[#F87171]" role="alert">Error: {error}</p>
        <button
          className="text-[0.75rem] tracking-[0.04em] px-[0.7rem] py-[0.4rem] border border-border rounded-sm bg-transparent text-muted cursor-pointer transition-colors duration-200 hover:text-foreground hover:border-foreground"
          onClick={retry}
        >
          retry
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface text-foreground">
      <div className="mx-auto max-w-4xl px-6 py-12">
        <SiteHeader
          theme={theme}
          onToggleTheme={toggleTheme}
          activeTab={activeTab}
          onNavigate={navigate}
          years={yearIndex.years}
          currentYear={currentYear}
          jumping={pending}
        />
        <main>
          {activeTab === '.md' && (
            <MdTab
              works={works}
              yearIndex={yearIndex}
              jumpYear={route.year}
              jumpWork={jumpWork}
              jumpSeq={seq}
              jumping={pending}
              onNavigate={navigate}
              onDownload={() => downloadMarkdown(works)}
            />
          )}
          <Suspense fallback={<div className="font-display text-[0.75rem] text-subtle">&hellip;</div>}>
            {activeTab === 'curl' && <CurlTab works={works} />}
            {activeTab === 'bin' && <BinTab works={works} theme={theme} />}
            {activeTab === 'skill' && <SkillTab />}
          </Suspense>
        </main>
      </div>
    </div>
  )
}
