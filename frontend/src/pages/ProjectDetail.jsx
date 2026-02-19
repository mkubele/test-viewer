import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, Trash2, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { getProject, getProjectRuns, deleteRun, getTrends, getTests } from '../api/projects'
import { formatDate } from '../utils/dates'
import TrendChart from '../components/charts/TrendChart'
import DurationChart from '../components/charts/DurationChart'
import UploadDialog from '../components/UploadDialog'
import TestResultBadge from '../components/TestResultBadge'
import TestTrendModal from '../components/TestTrendModal'

export default function ProjectDetail() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [testsPage, setTestsPage] = useState(1)
  const [showUpload, setShowUpload] = useState(false)
  const [activeTab, setActiveTab] = useState('runs')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [selectedTest, setSelectedTest] = useState(null)
  const limit = 15
  const testsLimit = 20

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput)
      setTestsPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [searchInput])

  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(projectId),
  })

  const { data: runsData, isLoading: runsLoading } = useQuery({
    queryKey: ['runs', projectId, page],
    queryFn: () => getProjectRuns(projectId, page, limit),
  })

  const { data: trends } = useQuery({
    queryKey: ['trends', projectId],
    queryFn: () => getTrends(projectId),
  })

  const { data: testsData, isLoading: testsLoading } = useQuery({
    queryKey: ['tests', projectId, search, testsPage],
    queryFn: () => getTests(projectId, search, testsPage, testsLimit),
    enabled: activeTab === 'tests',
  })

  const deleteMutation = useMutation({
    mutationFn: (runId) => deleteRun(projectId, runId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['runs', projectId] })
      queryClient.invalidateQueries({ queryKey: ['trends', projectId] })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
  })

  function handleDeleteRun(e, runId) {
    e.stopPropagation()
    if (window.confirm('Delete this run?')) {
      deleteMutation.mutate(runId)
    }
  }

  const runs = runsData?.runs || []
  const totalPages = runsData?.pagination?.pages || 1
  const tests = testsData?.tests || []
  const testsTotalPages = testsData?.pagination?.pages || 1

  function formatDuration(seconds) {
    if (!seconds && seconds !== 0) return '-'
    const s = Number(seconds)
    if (s < 60) return `${s.toFixed(1)}s`
    const m = Math.floor(s / 60)
    const rem = (s % 60).toFixed(0)
    return `${m}m ${rem}s`
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{project?.name || 'Project'}</h1>
          {project?.description && (
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{project.description}</p>
          )}
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-2 text-sm"
        >
          <Upload size={18} />
          Upload Run
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
        <TrendChart data={trends} />
        <DurationChart data={trends} />
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 mb-4">
        <button
          onClick={() => setActiveTab('runs')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'runs'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          Runs
        </button>
        <button
          onClick={() => setActiveTab('tests')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'tests'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          Test History
        </button>
      </div>

      {activeTab === 'runs' && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-gray-900 dark:text-white font-semibold">Test Runs</h3>
          </div>

          {runsLoading ? (
            <p className="text-gray-500 dark:text-gray-400 p-5">Loading runs...</p>
          ) : runs.length === 0 ? (
            <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-12">
              No test runs yet. Upload your first test report.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 text-left">
                      <th className="px-5 py-3 font-medium">Run Name</th>
                      <th className="px-5 py-3 font-medium">Branch</th>
                      <th className="px-5 py-3 font-medium">Date</th>
                      <th className="px-5 py-3 font-medium text-right">Total</th>
                      <th className="px-5 py-3 font-medium text-right">Passed</th>
                      <th className="px-5 py-3 font-medium text-right">Failed</th>
                      <th className="px-5 py-3 font-medium text-right">Skipped</th>
                      <th className="px-5 py-3 font-medium text-right">Duration</th>
                      <th className="px-5 py-3 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((run) => (
                      <tr
                        key={run.id}
                        onClick={() => navigate(`/projects/${projectId}/runs/${run.id}`)}
                        className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer transition-colors"
                      >
                        <td className="px-5 py-3 text-gray-900 dark:text-white font-medium">
                          {run.run_name || `Run #${run.id}`}
                        </td>
                        <td className="px-5 py-3 text-gray-500 dark:text-gray-400">
                          {run.branch && (
                            <span className="bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2 py-0.5 rounded text-xs">
                              {run.branch}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-gray-500 dark:text-gray-400">
                          {formatDate(run.uploaded_at)}
                        </td>
                        <td className="px-5 py-3 text-right text-gray-900 dark:text-white">{run.total}</td>
                        <td className="px-5 py-3 text-right text-green-600 dark:text-green-400">{run.passed}</td>
                        <td className="px-5 py-3 text-right text-red-600 dark:text-red-400">{run.failed + run.errors}</td>
                        <td className="px-5 py-3 text-right text-yellow-600 dark:text-yellow-400">{run.skipped}</td>
                        <td className="px-5 py-3 text-right text-gray-500 dark:text-gray-400">
                          {formatDuration(run.duration)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={(e) => handleDeleteRun(e, run.id)}
                            className="text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-800">
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 transition-colors"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 transition-colors"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'tests' && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3">
            <h3 className="text-gray-900 dark:text-white font-semibold">Test History</h3>
            <div className="relative ml-auto">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search tests..."
                className="bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg pl-9 pr-3 py-1.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64"
              />
            </div>
          </div>

          {testsLoading ? (
            <p className="text-gray-500 dark:text-gray-400 p-5">Loading tests...</p>
          ) : tests.length === 0 ? (
            <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-12">
              {search ? 'No tests match your search.' : 'No test history available yet.'}
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 text-left">
                      <th className="px-5 py-3 font-medium">Test Name</th>
                      <th className="px-5 py-3 font-medium">Last Status</th>
                      <th className="px-5 py-3 font-medium text-right">Pass Rate</th>
                      <th className="px-5 py-3 font-medium text-right">Avg Duration</th>
                      <th className="px-5 py-3 font-medium text-right">Runs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tests.map((test) => {
                      const passRate = test.run_count > 0 ? ((test.passed_count / test.run_count) * 100).toFixed(1) : '0.0'
                      return (
                        <tr
                          key={test.group_key}
                          onClick={() => setSelectedTest(test)}
                          className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer transition-colors"
                        >
                          <td className="px-5 py-3 max-w-md">
                            <div className="text-gray-900 dark:text-white font-medium truncate">
                              {test.test_name || test.full_name}
                            </div>
                            {(() => {
                              try {
                                const params = JSON.parse(test.latest_parameters || '[]')
                                if (!params.length) return null
                                return (
                                  <div className="text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5">
                                    {params.map((p) => p.value).join(', ')}
                                  </div>
                                )
                              } catch { return null }
                            })()}
                          </td>
                          <td className="px-5 py-3">
                            <TestResultBadge status={test.latest_status} />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <span className={`font-medium ${
                              Number(passRate) >= 90 ? 'text-green-600 dark:text-green-400'
                                : Number(passRate) >= 70 ? 'text-yellow-600 dark:text-yellow-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}>
                              {passRate}%
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right text-gray-500 dark:text-gray-400">
                            {formatDuration(test.avg_duration)}
                          </td>
                          <td className="px-5 py-3 text-right text-gray-500 dark:text-gray-400">
                            {test.run_count}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {testsTotalPages > 1 && (
                <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-800">
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    Page {testsPage} of {testsTotalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setTestsPage((p) => Math.max(1, p - 1))}
                      disabled={testsPage === 1}
                      className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 transition-colors"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      onClick={() => setTestsPage((p) => Math.min(testsTotalPages, p + 1))}
                      disabled={testsPage === testsTotalPages}
                      className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 transition-colors"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {showUpload && (
        <UploadDialog
          projectId={projectId}
          onClose={() => setShowUpload(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['runs', projectId] })
            queryClient.invalidateQueries({ queryKey: ['trends', projectId] })
            queryClient.invalidateQueries({ queryKey: ['projects'] })
          }}
        />
      )}

      {selectedTest && (
        <TestTrendModal
          projectId={projectId}
          groupKey={selectedTest.group_key}
          testName={selectedTest.test_name || selectedTest.full_name}
          onClose={() => setSelectedTest(null)}
        />
      )}
    </div>
  )
}
