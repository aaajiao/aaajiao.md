import { ThemeToggle } from './ThemeToggle'

export type TabId = '.md' | 'curl' | 'bin' | 'skill'

const TABS: TabId[] = ['.md', 'curl', 'bin', 'skill']

interface SiteHeaderProps {
  theme: string
  onToggleTheme: () => void
  activeTab: TabId
  onTabChange: (tab: TabId) => void
}

export function SiteHeader({ theme, onToggleTheme, activeTab, onTabChange }: SiteHeaderProps) {
  return (
    <header className="flex items-end justify-between gap-3 pb-8 mb-8 border-b border-border">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-[1.2rem] gap-y-2">
          <h1 className="font-display text-[2rem] sm:text-[2.5rem] font-medium tracking-[-0.02em] leading-none text-foreground">aaajiao</h1>
          <nav className="flex flex-wrap gap-[0.15rem]" aria-label="Views">
            {TABS.map((tab) => (
              <button
                key={tab}
                className={`font-display text-[0.8rem] tracking-[0.02em] px-[0.65rem] py-1 border rounded-sm cursor-pointer transition-colors duration-200 ${
                  activeTab === tab
                    ? 'text-foreground bg-code border-border'
                    : 'text-subtle bg-transparent border-transparent hover:text-muted'
                }`}
                aria-current={activeTab === tab ? 'page' : undefined}
                onClick={() => onTabChange(tab)}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>
        <p className="font-display text-[0.8rem] text-subtle mt-[0.4rem] tracking-[0.04em]">作品档案 / Works Archive</p>
      </div>
      <div className="flex items-center shrink-0">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  )
}
