import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { getTestTrend } from '../api/projects'
import { useTheme } from '../context/ThemeContext'
import { formatDate, formatDateShort } from '../utils/dates'
import TestStatusChart from './charts/TestStatusChart'
import TestResultBadge from './TestResultBadge'

export default function TestTrendModal({ projectId, groupKey, testName, onClose }) {
  const navigate = useNavigate()
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const grid = isDark ? '#374151' : '#e5e7eb'
  const axis = isDark ? '#9ca3af' : '#6b7280'
  const tooltipBg = isDark ? '#1f2937' : '#ffffff'
  const tooltipBorder = isDark ? '#374151' : '#e5e7eb'
  const tooltipText = isDark ? '#fff' : '#111827'

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const { data, isLoading } = useQuery({
    queryKey: ['testTrend', projectId, groupKey],
    queryFn: () => getTestTrend(projectId, groupKey),
  })

  const runs = data || []
  const passedCount = runs.filter((r) => r.status === 'passed').length
  const totalCount = runs.length

  const durationData = runs
    .filter((r) => r.duration != null)
    .map((r) => ({
      ...r,
      date: formatDateShort(r.uploaded_at || r.date),
      duration: Number(r.duration) || 0,
    }))

  function formatDuration(seconds) {
    const s = Number(seconds) || 0
    if (s < 60) return `${s.toFixed(2)}s`
    const m = Math.floor(s / 60)
    const rem = (s % 60).toFixed(0)
    return `${m}m ${rem}s`
  }

  return (
    <div className="fixed inset-0 bg-black/40 dark:bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white truncate pr-4">{testName || fullName}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-white flex-shrink-0">
            <X size={20} />
          </button>
        </div>

        {isLoading ? (
          <p className="text-gray-500 dark:text-gray-400 text-sm">Loading trend data...</p>
        ) : (
          <>
            <div className="mb-6">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Pass rate: <span className="text-gray-900 dark:text-white font-medium">{passedCount}/{totalCount} runs passed</span>
                {totalCount > 0 && (
                  <span className="ml-2 text-gray-400 dark:text-gray-500">({((passedCount / totalCount) * 100).toFixed(1)}%)</span>
                )}
              </p>
            </div>

            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Status Over Time</h3>
              <TestStatusChart data={runs} />
            </div>

            {durationData.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Duration Over Time</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={durationData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={grid} />
                    <XAxis dataKey="date" stroke={axis} fontSize={11} />
                    <YAxis stroke={axis} fontSize={11} tickFormatter={(v) => `${Number(v).toFixed(1)}s`} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        border: `1px solid ${tooltipBorder}`,
                        borderRadius: '8px',
                        color: tooltipText,
                      }}
                      formatter={(value) => [`${Number(value).toFixed(2)}s`, 'Duration']}
                    />
                    <Line type="monotone" dataKey="duration" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            <div>
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Run History</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 text-left">
                      <th className="px-3 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Run Name</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium text-right">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.slice(0, 30).map((r, i) => (
                      <tr
                        key={i}
                        onClick={() => { onClose(); navigate(`/projects/${projectId}/runs/${r.run_id}`) }}
                        className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer transition-colors"
                      >
                        <td className="px-3 py-2 text-gray-500 dark:text-gray-400">
                          {formatDate(r.uploaded_at || r.date)}
                        </td>
                        <td className="px-3 py-2 text-gray-900 dark:text-white">{r.run_name || `Run #${r.run_id}`}</td>
                        <td className="px-3 py-2"><TestResultBadge status={r.status} /></td>
                        <td className="px-3 py-2 text-right text-gray-500 dark:text-gray-400">{formatDuration(r.duration)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
