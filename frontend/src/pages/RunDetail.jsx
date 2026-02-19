import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, ChevronDown, Clock, CheckCircle, XCircle, MinusCircle, AlertTriangle } from 'lucide-react'
import { getRun, getProjects, getTestCaseSteps } from '../api/projects'
import TestResultBadge from '../components/TestResultBadge'
import StepTree from '../components/StepTree'

function LazySteps({ projectId, runId, caseId, hasSteps }) {
  const { data: steps = [] } = useQuery({
    queryKey: ['steps', caseId],
    queryFn: () => getTestCaseSteps(projectId, runId, caseId),
    enabled: !!hasSteps,
    staleTime: Infinity,
  })
  return <StepTree steps={steps} />
}

export default function RunDetail() {
  const { projectId, runId } = useParams()
  const [expandedSuites, setExpandedSuites] = useState({})
  const [expandedCases, setExpandedCases] = useState({})

  const { data: projectsData } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  })
  const project = projectsData?.projects?.find((p) => String(p.id) === String(projectId))

  const { data: run, isLoading } = useQuery({
    queryKey: ['run', projectId, runId],
    queryFn: () => getRun(projectId, runId),
  })

  function toggleSuite(suiteId) {
    setExpandedSuites((prev) => ({ ...prev, [suiteId]: !prev[suiteId] }))
  }

  function toggleCase(caseId) {
    setExpandedCases((prev) => ({ ...prev, [caseId]: !prev[caseId] }))
  }

  function formatDuration(seconds) {
    if (!seconds && seconds !== 0) return '-'
    const s = Number(seconds)
    if (s < 60) return `${s.toFixed(2)}s`
    const m = Math.floor(s / 60)
    const rem = (s % 60).toFixed(0)
    return `${m}m ${rem}s`
  }

  if (isLoading) return <p className="text-gray-500 dark:text-gray-400">Loading run details...</p>
  if (!run) return <p className="text-gray-500 dark:text-gray-400">Run not found.</p>

  const passRate = run.total > 0 ? (run.passed / run.total) * 100 : 0
  const suites = run.suites || []
  const failedCases = suites
    .flatMap((s) => (s.testCases || []).map((c) => ({ ...c, suite_name: s.name })))
    .filter((c) => c.status === 'failed' || c.status === 'error')

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 mb-6">
        <Link to="/dashboard" className="hover:text-gray-900 dark:hover:text-white transition-colors">Dashboard</Link>
        <ChevronRight size={14} />
        <Link to={`/projects/${projectId}`} className="hover:text-gray-900 dark:hover:text-white transition-colors">
          {project?.name || 'Project'}
        </Link>
        <ChevronRight size={14} />
        <span className="text-gray-900 dark:text-white">{run.run_name || `Run #${run.id}`}</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
        {run.run_name || `Run #${run.id}`}
      </h1>
      {run.branch && (
        <span className="inline-block bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2.5 py-0.5 rounded text-xs text-gray-600 dark:text-gray-300 mb-6">
          {run.branch}
        </span>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6 mt-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-center">
          <p className="text-gray-500 dark:text-gray-400 text-xs mb-1">Total Tests</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{run.total}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-green-300 dark:border-green-500/30 rounded-xl p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <CheckCircle size={14} className="text-green-500 dark:text-green-400" />
            <p className="text-gray-500 dark:text-gray-400 text-xs">Passed</p>
          </div>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{run.passed}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-red-300 dark:border-red-500/30 rounded-xl p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <XCircle size={14} className="text-red-500 dark:text-red-400" />
            <p className="text-gray-500 dark:text-gray-400 text-xs">Failed</p>
          </div>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">{run.failed + run.errors}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-yellow-300 dark:border-yellow-500/30 rounded-xl p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <MinusCircle size={14} className="text-yellow-500 dark:text-yellow-400" />
            <p className="text-gray-500 dark:text-gray-400 text-xs">Skipped</p>
          </div>
          <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{run.skipped}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <Clock size={14} className="text-gray-500 dark:text-gray-400" />
            <p className="text-gray-500 dark:text-gray-400 text-xs">Duration</p>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatDuration(run.duration)}</p>
        </div>
      </div>

      {/* Pass rate bar */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-500 dark:text-gray-400">Pass Rate</span>
          <span className="text-sm font-semibold text-gray-900 dark:text-white">{passRate.toFixed(1)}%</span>
        </div>
        <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-3 overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${passRate}%`,
              backgroundColor: passRate > 90 ? '#22c55e' : passRate >= 70 ? '#eab308' : '#ef4444',
            }}
          />
        </div>
      </div>

      {/* Failed tests section */}
      {failedCases.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-red-500 dark:text-red-400 flex items-center gap-2 mb-4">
            <AlertTriangle size={20} />
            Failed Tests ({failedCases.length})
          </h2>
          <div className="space-y-2">
            {failedCases.map((tc, idx) => {
              const key = `failed-${idx}`
              const isExpanded = expandedCases[key]
              return (
                <div key={key} className="bg-white dark:bg-gray-900 border border-red-200 dark:border-red-500/20 rounded-lg overflow-hidden">
                  <button
                    onClick={() => toggleCase(key)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-red-50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    {isExpanded
                      ? <ChevronDown size={16} className="text-gray-400 dark:text-gray-500 flex-shrink-0" />
                      : <ChevronRight size={16} className="text-gray-400 dark:text-gray-500 flex-shrink-0" />}
                    <TestResultBadge status={tc.status} />
                    <span className="text-gray-900 dark:text-white text-sm font-medium truncate">{tc.name}</span>
                    {tc.classname && (
                      <span className="text-gray-400 dark:text-gray-500 text-xs truncate ml-auto">{tc.classname}</span>
                    )}
                    <span className="text-gray-400 dark:text-gray-500 text-xs flex-shrink-0">
                      {formatDuration(tc.time)}
                    </span>
                  </button>
                  {isExpanded && (
                    <div className="px-4 pb-4 pl-12">
                      {(() => {
                        const params = (() => { try { return JSON.parse(tc.parameters || '[]') } catch { return [] } })()
                        return params.length > 0 && (
                          <div className="mb-2">
                            <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Parameters</p>
                            <table className="text-xs w-full mb-2">
                              <tbody>
                                {params.map((p, pi) => (
                                  <tr key={pi} className="border-b border-gray-100 dark:border-gray-800">
                                    <td className="text-gray-500 dark:text-gray-400 pr-3 py-0.5 font-medium">{p.name}</td>
                                    <td className="text-gray-700 dark:text-gray-300 py-0.5 font-mono">{p.value}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )
                      })()}
                      {tc.message && (
                        <div className="mb-2">
                          <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Message</p>
                          <p className="text-sm text-red-600 dark:text-red-300 font-mono bg-red-50 dark:bg-gray-800 rounded px-3 py-2 whitespace-pre-wrap break-all">
                            {tc.message}
                          </p>
                        </div>
                      )}
                      {tc.stack_trace && (
                        <div className="mb-2">
                          <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Stack Trace</p>
                          <pre className="text-xs text-gray-600 dark:text-gray-400 font-mono bg-gray-50 dark:bg-gray-800 rounded px-3 py-2 overflow-x-auto max-h-64 whitespace-pre-wrap">
                            {tc.stack_trace}
                          </pre>
                        </div>
                      )}
                      <LazySteps projectId={projectId} runId={runId} caseId={tc.id} hasSteps={tc.has_steps} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Test Suites */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Test Suites ({suites.length})</h2>
        <div className="space-y-2">
          {suites.map((suite) => {
            const isExpanded = expandedSuites[suite.id]
            const cases = suite.testCases || []
            const suitePassed = cases.filter((c) => c.status === 'passed').length
            const suiteFailed = cases.filter((c) => c.status === 'failed' || c.status === 'error').length
            return (
              <div key={suite.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleSuite(suite.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                >
                  {isExpanded
                    ? <ChevronDown size={16} className="text-gray-400 dark:text-gray-500" />
                    : <ChevronRight size={16} className="text-gray-400 dark:text-gray-500" />}
                  <span className="text-gray-900 dark:text-white text-sm font-medium truncate flex-1">{suite.name}</span>
                  <span className="text-green-600 dark:text-green-400 text-xs">{suitePassed}P</span>
                  {suiteFailed > 0 && <span className="text-red-500 dark:text-red-400 text-xs">{suiteFailed}F</span>}
                  <span className="text-gray-400 dark:text-gray-500 text-xs">{cases.length} tests</span>
                </button>

                {isExpanded && cases.length > 0 && (
                  <div className="border-t border-gray-100 dark:border-gray-800">
                    {cases.map((tc, idx) => {
                      const caseKey = `suite-${suite.id}-${idx}`
                      const caseExpanded = expandedCases[caseKey]
                      const hasDetails = tc.message || tc.stack_trace || tc.has_steps || tc.parameters
                      return (
                        <div key={caseKey} className="border-b border-gray-100 dark:border-gray-800 last:border-b-0">
                          <div
                            onClick={() => hasDetails && toggleCase(caseKey)}
                            className={`flex items-center gap-3 px-4 py-2.5 pl-10 ${
                              hasDetails ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/30' : ''
                            }`}
                          >
                            {hasDetails ? (
                              caseExpanded
                                ? <ChevronDown size={14} className="text-gray-300 dark:text-gray-600 flex-shrink-0" />
                                : <ChevronRight size={14} className="text-gray-300 dark:text-gray-600 flex-shrink-0" />
                            ) : (
                              <span className="w-3.5 flex-shrink-0" />
                            )}
                            <TestResultBadge status={tc.status} />
                            <span className="text-gray-700 dark:text-gray-200 text-sm truncate flex-1">{tc.name}</span>
                            {tc.classname && (
                              <span className="text-gray-400 dark:text-gray-600 text-xs truncate max-w-48">{tc.classname}</span>
                            )}
                            <span className="text-gray-400 dark:text-gray-500 text-xs flex-shrink-0">
                              {formatDuration(tc.time)}
                            </span>
                          </div>
                          {caseExpanded && (
                            <div className="px-4 pb-3 pl-16">
                              {(() => {
                                const params = (() => { try { return JSON.parse(tc.parameters || '[]') } catch { return [] } })()
                                return params.length > 0 && (
                                  <div className="mb-2">
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Parameters</p>
                                    <table className="text-xs w-full mb-2">
                                      <tbody>
                                        {params.map((p, pi) => (
                                          <tr key={pi} className="border-b border-gray-100 dark:border-gray-800">
                                            <td className="text-gray-500 dark:text-gray-400 pr-3 py-0.5 font-medium">{p.name}</td>
                                            <td className="text-gray-700 dark:text-gray-300 py-0.5 font-mono">{p.value}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )
                              })()}
                              {tc.message && (
                                <div className="mb-2">
                                  <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Message</p>
                                  <p className="text-sm text-red-600 dark:text-red-300 font-mono bg-red-50 dark:bg-gray-800 rounded px-3 py-2 whitespace-pre-wrap break-all">
                                    {tc.message}
                                  </p>
                                </div>
                              )}
                              {tc.stack_trace && (
                                <div className="mb-2">
                                  <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Stack Trace</p>
                                  <pre className="text-xs text-gray-600 dark:text-gray-400 font-mono bg-gray-50 dark:bg-gray-800 rounded px-3 py-2 overflow-x-auto max-h-64 whitespace-pre-wrap">
                                    {tc.stack_trace}
                                  </pre>
                                </div>
                              )}
                              <LazySteps projectId={projectId} runId={runId} caseId={tc.id} hasSteps={tc.has_steps} />
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
