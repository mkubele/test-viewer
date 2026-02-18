import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useTheme } from '../../context/ThemeContext'
import { formatDateShort } from '../../utils/dates'

export default function DurationChart({ data }) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const grid = isDark ? '#374151' : '#e5e7eb'
  const axis = isDark ? '#9ca3af' : '#6b7280'
  const tooltipBg = isDark ? '#1f2937' : '#ffffff'
  const tooltipBorder = isDark ? '#374151' : '#e5e7eb'
  const tooltipText = isDark ? '#fff' : '#111827'

  function formatMmSs(seconds) {
    const s = Math.round(Number(seconds) || 0)
    const m = Math.floor(s / 60)
    const rem = String(s % 60).padStart(2, '0')
    return `${m}:${rem}`
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
        <h3 className="text-gray-900 dark:text-white font-semibold mb-4">Run Duration</h3>
        <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-8">No duration data available yet</p>
      </div>
    )
  }

  const formatted = data.map((d) => ({
    ...d,
    date: formatDateShort(d.uploaded_at),
    duration: Number(d.duration) || 0,
  }))

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
      <h3 className="text-gray-900 dark:text-white font-semibold mb-4">Run Duration</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke={grid} />
          <XAxis dataKey="date" stroke={axis} fontSize={12} />
          <YAxis stroke={axis} fontSize={12} tickFormatter={formatMmSs} />
          <Tooltip
            contentStyle={{
              backgroundColor: tooltipBg,
              border: `1px solid ${tooltipBorder}`,
              borderRadius: '8px',
              color: tooltipText,
            }}
            formatter={(value) => [formatMmSs(value), 'Duration']}
          />
          <Line type="monotone" dataKey="duration" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
