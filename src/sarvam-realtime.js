/** Normalize the documented Saaras WebSocket event and common gateway envelopes. */
export function normalizeSarvamRealtimeEvent(message) {
  let parsed = message;
  if (typeof parsed === 'string') parsed = JSON.parse(parsed);
  if (parsed?.data && typeof parsed.data === 'string') {
    try { parsed = { ...parsed, data: JSON.parse(parsed.data) }; } catch { /* retain original payload */ }
  }
  const body = parsed?.data && typeof parsed.data === 'object' ? { ...parsed, ...parsed.data } : parsed;
  const eventValue = body?.event;
  const event = typeof eventValue === 'string'
    ? eventValue
    : eventValue?.type || eventValue?.name || body?.type || body?.message_type || '';
  const transcriptValue = body?.text ?? body?.transcript?.text ?? body?.transcript ?? '';
  const language = body?.language ?? body?.language_code ?? body?.languageCode ?? null;
  return { ...body, event: String(event), text: typeof transcriptValue === 'string' ? transcriptValue : '', language };
}
