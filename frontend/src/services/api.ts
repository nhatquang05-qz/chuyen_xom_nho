const base = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'
export async function apiStatus(kind: 'health' | 'ready') {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4000)
  try {
    const response = await fetch(`${base}/api/${kind}`, { signal: controller.signal })
    const body = await response.json()
    if (!response.ok) throw Error(body.error?.code ?? 'API_UNAVAILABLE')
    return body
  } finally { clearTimeout(timer) }
}
