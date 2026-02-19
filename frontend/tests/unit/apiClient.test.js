import client from '../../src/api/client'

describe('API client interceptor', () => {
  test('attaches Basic Auth header when rv_user and rv_pass are in localStorage', async () => {
    localStorage.setItem('rv_user', 'testuser')
    localStorage.setItem('rv_pass', 'testpass')

    const expectedHeader = 'Basic ' + btoa('testuser:testpass')
    let capturedHeader

    // Use adapter-level interception: runs after ALL request interceptors (avoids LIFO issue)
    const origAdapter = client.defaults.adapter
    client.defaults.adapter = async (config) => {
      capturedHeader = config.headers.Authorization
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config }
    }

    try {
      await client.get('/projects')
    } finally {
      client.defaults.adapter = origAdapter
    }

    expect(capturedHeader).toBe(expectedHeader)
  })

  test('does not attach Authorization when no credentials in localStorage', async () => {
    localStorage.clear()

    let capturedHeader

    const origAdapter = client.defaults.adapter
    client.defaults.adapter = async (config) => {
      capturedHeader = config.headers.Authorization
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config }
    }

    try {
      await client.get('/projects')
    } finally {
      client.defaults.adapter = origAdapter
    }

    expect(capturedHeader).toBeUndefined()
  })
})
