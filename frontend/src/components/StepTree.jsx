import { useState } from 'react'
import { ChevronRight, ChevronDown, Paperclip } from 'lucide-react'
import { convertAttachmentDates } from '../utils/dates'

const statusColors = {
  passed: 'bg-green-500',
  failed: 'bg-red-500',
  broken: 'bg-orange-500',
  error: 'bg-orange-500',
  skipped: 'bg-yellow-500',
}

function AttachmentView({ attachment }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(!open) }}
        className="flex items-center gap-1 text-xs text-indigo-500 dark:text-indigo-400 hover:underline mt-0.5"
      >
        <Paperclip size={10} />
        {attachment.name}
      </button>
      {open && (
        <div
          className="mt-1 text-xs font-mono text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-700 rounded-lg p-3 overflow-x-auto max-h-80 overflow-y-auto [&_h4]:font-semibold [&_h4]:text-gray-500 [&_h4]:dark:text-gray-400 [&_h4]:text-[10px] [&_h4]:uppercase [&_h4]:tracking-wide [&_h4]:mt-2 [&_h4]:mb-0.5 [&_pre]:whitespace-pre-wrap [&_pre]:break-all"
          dangerouslySetInnerHTML={{ __html: convertAttachmentDates(attachment.content) }}
        />
      )}
    </div>
  )
}

function StepRow({ step, depth = 0 }) {
  const isFailed = step.status === 'failed' || step.status === 'broken' || step.status === 'error'
  const [expanded, setExpanded] = useState(isFailed)
  const duration = step.stop && step.start ? ((step.stop - step.start) / 1000).toFixed(2) + 's' : null
  const hasChildren = step.steps?.length > 0
  const attachments = (step.attachments || []).filter(a => a.content)
  const clickable = hasChildren || attachments.length > 0
  const dotColor = statusColors[step.status] || 'bg-gray-400'

  return (
    <div>
      <div
        className={`flex items-center gap-2 py-1 ${clickable ? 'cursor-pointer' : ''}`}
        style={{ paddingLeft: `${depth * 16}px` }}
        onClick={() => clickable && setExpanded(!expanded)}
      >
        {clickable ? (
          expanded
            ? <ChevronDown size={14} className="text-gray-400 dark:text-gray-500 flex-shrink-0" />
            : <ChevronRight size={14} className="text-gray-400 dark:text-gray-500 flex-shrink-0" />
        ) : (
          <span className="w-3.5 flex-shrink-0" />
        )}
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dotColor}`} />
        <span className={`text-sm truncate ${isFailed ? 'font-semibold text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>
          {step.name}
        </span>
        {duration && (
          <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto flex-shrink-0">{duration}</span>
        )}
      </div>
      {expanded && (
        <>
          {hasChildren && (
            <div className="border-l border-gray-200 dark:border-gray-700" style={{ marginLeft: `${depth * 16 + 7}px` }}>
              {step.steps.map((child, i) => (
                <StepRow key={i} step={child} depth={depth + 1} />
              ))}
            </div>
          )}
          {attachments.length > 0 && (
            <div style={{ paddingLeft: `${depth * 16 + 22}px` }} className="space-y-0.5 mb-1">
              {attachments.map((att, i) => (
                <AttachmentView key={i} attachment={att} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function StepTree({ steps }) {
  const [expanded, setExpanded] = useState(true)

  if (!steps || steps.length === 0) return null

  return (
    <div className="mt-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 flex items-center gap-1 mb-1"
      >
        {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        Steps ({steps.length})
      </button>
      {expanded && (
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2">
          {steps.map((step, i) => (
            <StepRow key={i} step={step} depth={0} />
          ))}
        </div>
      )}
    </div>
  )
}
