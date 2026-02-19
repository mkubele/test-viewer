import client from './client'

export async function getProjects(page = 1, limit = 12) {
  const { data } = await client.get('/projects', { params: { page, limit } })
  return data
}

export async function getProject(id) {
  const { data } = await client.get(`/projects/${id}`)
  return data
}

export async function createProject(payload) {
  const { data } = await client.post('/projects', payload)
  return data
}

export async function deleteProject(id) {
  const { data } = await client.delete(`/projects/${id}`)
  return data
}

export async function getProjectRuns(projectId, page = 1, limit = 20) {
  const { data } = await client.get(`/projects/${projectId}/runs`, {
    params: { page, limit },
  })
  return data
}

export async function getRun(projectId, runId) {
  const { data } = await client.get(`/projects/${projectId}/runs/${runId}`)
  return data
}

export async function uploadRun(projectId, files, runName, branch) {
  const form = new FormData()
  const fileList = Array.isArray(files) ? files : [files]
  fileList.forEach((f) => form.append('files', f))
  if (runName) form.append('run_name', runName)
  if (branch) form.append('branch', branch)
  const { data } = await client.post(`/projects/${projectId}/runs`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function deleteRun(projectId, runId) {
  const { data } = await client.delete(`/projects/${projectId}/runs/${runId}`)
  return data
}

export async function getTrends(projectId) {
  const { data } = await client.get(`/projects/${projectId}/trends`)
  return data
}

export async function getTests(projectId, search = '', page = 1, limit = 20) {
  const params = { page, limit }
  if (search) params.search = search
  const { data } = await client.get(`/projects/${projectId}/tests`, { params })
  return data
}

export async function getTestTrend(projectId, fullName) {
  const { data } = await client.get(`/projects/${projectId}/tests/trend`, { params: { name: fullName } })
  return data
}

export async function getTestCaseSteps(projectId, runId, caseId) {
  const { data } = await client.get(`/projects/${projectId}/runs/${runId}/cases/${caseId}/steps`)
  return data
}
