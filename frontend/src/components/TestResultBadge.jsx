const styles = {
  passed: 'bg-green-500/20 text-green-400',
  failed: 'bg-red-500/20 text-red-400',
  skipped: 'bg-yellow-500/20 text-yellow-400',
  error: 'bg-orange-500/20 text-orange-400',
}

export default function TestResultBadge({ status }) {
  const cls = styles[status] || 'bg-gray-500/20 text-gray-400'
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${cls}`}>
      {status}
    </span>
  )
}
