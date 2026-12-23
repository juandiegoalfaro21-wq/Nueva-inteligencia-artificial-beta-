import type { AiGeneratedPayload } from '../types';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new Error('El servidor devolvió una respuesta inválida.');
  }
  if (!res.ok) {
    throw new Error(String(data.error || `Error HTTP ${res.status}`));
  }
  return data as T;
}

export async function generateAppWithAi(prompt: string): Promise<AiGeneratedPayload> {
  return postJson<AiGeneratedPayload>('/api/ai/generate', { prompt });
}

export async function editAppWithAi(params: {
  prompt: string;
  currentName: string;
  currentCode: string;
  chatHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<AiGeneratedPayload> {
  return postJson<AiGeneratedPayload>('/api/ai/edit', params);
}

export async function repairAppWithAi(params: {
  currentName: string;
  currentCode: string;
  errorMessage: string;
}): Promise<AiGeneratedPayload> {
  return postJson<AiGeneratedPayload>('/api/ai/repair', params);
}
