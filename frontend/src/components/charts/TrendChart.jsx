import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { useTheme } from '../../context/ThemeContext'
import { formatDateShort } from '../../utils/dates'

export default function TrendChart({ data }) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const grid = isDark ? '#374151' : '#e5e7eb'
  const axis = isDark ? '#9ca3af' : '#6b7280'
  const tooltipBg = isDark ? '#1f2937' : '#ffffff'
  const tooltipBorder = isDark ? '#374151' : '#e5e7eb'
  const tooltipText = isDark ? '#fff' : '#111827'

  if (!data || data.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
        <h3 className="text-gray-900 dark:text-white font-semibold mb-4">Test Trends</h3>
        <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-8">No trend data available yet</p>
      </div>
    )
  }

  const formatted = data.map((d) => ({
    ...d,
    failed: (d.failed || 0) + (d.errors || 0),
    date: formatDateShort(d.uploaded_at),
  }))

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
      <h3 className="text-gray-900 dark:text-white font-semibold mb-4">Test Trends</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke={grid} />
          <XAxis dataKey="date" stroke={axis} fontSize={12} />
          <YAxis stroke={axis} fontSize={12} />
          <Tooltip
            contentStyle={{
              backgroundColor: tooltipBg,
              border: `1px solid ${tooltipBorder}`,
              borderRadius: '8px',
              color: tooltipText,
            }}
          />
          <Legend />
          <Line type="monotone" dataKey="passed" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="failed" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="skipped" stroke="#eab308" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
