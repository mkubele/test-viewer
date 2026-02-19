import { useNavigate } from 'react-router-dom'
import { FolderOpen } from 'lucide-react'
import { formatDate } from '../utils/dates'

export default function ProjectCard({ project }) {
  const navigate = useNavigate()
  const hasRun = project.latest_total != null
  const passRate = hasRun && project.latest_total > 0 ? (project.latest_passed / project.latest_total) * 100 : null

  let borderColor = 'border-gray-200 dark:border-gray-700'
  if (passRate !== null) {
    if (passRate > 90) borderColor = 'border-green-400/60 dark:border-green-500/50'
    else if (passRate >= 70) borderColor = 'border-yellow-400/60 dark:border-yellow-500/50'
    else borderColor = 'border-red-400/60 dark:border-red-500/50'
  }

  let rateColor = 'text-gray-400'
  if (passRate !== null) {
    if (passRate > 90) rateColor = 'text-green-500 dark:text-green-400'
    else if (passRate >= 70) rateColor = 'text-yellow-500 dark:text-yellow-400'
    else rateColor = 'text-red-500 dark:text-red-400'
  }

  return (
    <div
      onClick={() => navigate(`/projects/${project.id}`)}
      className={`bg-white dark:bg-gray-900 border ${borderColor} rounded-xl p-5 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <FolderOpen size={18} className="text-indigo-500 dark:text-indigo-400" />
          <h3 className="text-gray-900 dark:text-white font-semibold">{project.name}</h3>
        </div>
        {passRate !== null && (
          <span className={`text-2xl font-bold ${rateColor}`}>
            {passRate.toFixed(0)}%
          </span>
        )}
      </div>

      {project.description && (
        <p className="text-gray-500 dark:text-gray-400 text-sm mb-3 line-clamp-2">{project.description}</p>
      )}

      {hasRun ? (
        <div className="space-y-2">
          <div className="flex gap-4 text-xs text-gray-500 dark:text-gray-400">
            <span>Total: <span className="text-gray-900 dark:text-white">{project.latest_total}</span></span>
            <span>Passed: <span className="text-green-500 dark:text-green-400">{project.latest_passed}</span></span>
            <span>Failed: <span className="text-red-500 dark:text-red-400">{project.latest_failed + (project.latest_errors || 0)}</span></span>
            <span>Skipped: <span className="text-yellow-500 dark:text-yellow-400">{project.latest_skipped}</span></span>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500">
            Last run: {formatDate(project.latest_run_at)}
          </p>
        </div>
      ) : (
        <p className="text-xs text-gray-400 dark:text-gray-500">No runs yet</p>
      )}
    </div>
  )
}
