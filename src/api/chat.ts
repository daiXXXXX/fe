import { api } from './client'

type Run = { workflow_id: string; session_id: string }
type RunResult = { status: string; result?: string }

export async function startRun(input: { prompt: string; session_id?: string }) {
  const { data } = await api.post<Run>('/agent/runs', input)
  if (!data.workflow_id || !data.session_id) throw new Error('对话响应无效')
  return data
}

export async function getRun(workflowId: string, signal: AbortSignal) {
  const { data } = await api.get<RunResult>('/agent/runs/' + encodeURIComponent(workflowId), { signal })
  return data
}
