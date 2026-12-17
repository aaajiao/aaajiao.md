import { memo, useMemo } from 'react'
import { Streamdown } from 'streamdown/core'
import { workToMarkdown } from '../lib/jsonToMarkdown'
import { highlightJson } from '../lib/jsonHighlight'
import { COMPONENTS, LINK_SAFETY } from '../lib/streamdown'
import { yearAnchorId } from '../lib/years'
import type { Work } from '../../shared/types'

interface WorkLayeredProps {
  work: Work
  showJson: boolean
  /** Set on the first work of a year: it becomes the `#2019` jump target */
  anchorYear?: number
}

export const WorkLayered = memo(function WorkLayered({ work, showJson, anchorYear }: WorkLayeredProps) {
  const jsonHtml = useMemo(() => showJson ? highlightJson(work) : '', [work, showJson])

  return (
    <div
      className="relative"
      id={anchorYear === undefined ? undefined : yearAnchorId(anchorYear)}
      data-year-anchor={anchorYear}
    >
      {showJson && (
        <div className="absolute inset-0 overflow-hidden z-0 opacity-[0.22] pointer-events-none" aria-hidden="true">
          <pre
            className="font-display text-[0.7rem] leading-[1.4] whitespace-pre-wrap break-all text-foreground m-0 p-0"
            dangerouslySetInnerHTML={{ __html: jsonHtml }}
          />
        </div>
      )}
      <div className="relative z-[1] mix-blend-multiply dark:mix-blend-screen">
        <Streamdown mode="static" linkSafety={LINK_SAFETY} components={COMPONENTS}>
          {workToMarkdown(work)}
        </Streamdown>
      </div>
    </div>
  )
})
