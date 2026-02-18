import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { useTheme } from '../../context/ThemeContext'
import { formatDateShort } from '../../utils/dates'

const CustomDot = (props) => {
  const { cx, cy, payload } = props
  const color = payload.status === 'passed' ? '#22c55e' : payload.status === 'skipped' ? '#eab308' : '#ef4444'
  return <circle cx={cx} cy={cy} r={6} fill={color} stroke="none" />
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  const statusColors = { passed: 'text-green-500', failed: 'text-red-500', error: 'text-red-500', skipped: 'text-yellow-500', broken: 'text-orange-500' }
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm shadow-lg">
      <p className="text-gray-500 dark:text-gray-400 text-xs">{d.date}</p>
      {d.run_name && <p className="text-gray-700 dark:text-gray-200 text-xs">{d.run_name}</p>}
      <p className={`font-medium capitalize ${statusColors[d.status] || 'text-gray-500'}`}>{d.status}</p>
      {d.duration != null && <p className="text-gray-500 dark:text-gray-400 text-xs">{Number(d.duration).toFixed(2)}s</p>}
    </div>
  )
}

export default function TestStatusChart({ data }) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const grid = isDark ? '#374151' : '#e5e7eb'
  const axis = isDark ? '#9ca3af' : '#6b7280'

  if (!data || data.length === 0) {
    return <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-8">No trend data</p>
  }

  const formatted = data.map((d) => ({
    ...d,
    statusValue: d.status === 'passed' ? 1 : d.status === 'skipped' ? 0.5 : 0,
    date: formatDateShort(d.uploaded_at || d.date),
  }))

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={formatted}>
        <CartesianGrid strokeDasharray="3 3" stroke={grid} />
        <XAxis dataKey="date" stroke={axis} fontSize={11} />
        <YAxis hide={true} domain={[-0.1, 1.1]} />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone"
          dataKey="statusValue"
          stroke={isDark ? '#6b7280' : '#9ca3af'}
          strokeWidth={1}
          dot={<CustomDot />}
          activeDot={{ r: 8 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
