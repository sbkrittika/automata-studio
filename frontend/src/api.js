const configuredApiUrl = import.meta.env.VITE_API_URL?.trim() || '';
const API_BASE_URL = configuredApiUrl === 'automata-studio-api'
  ? 'https://automata-studio-api.onrender.com'
  : configuredApiUrl
    ? `${configuredApiUrl.startsWith('http') ? '' : 'https://'}${configuredApiUrl}`.replace(/\/+$/, '')
    : '';

export async function convertAutomaton(input) {
  const response = await fetch(`${API_BASE_URL}/api/convert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The backend returned an unreadable response.');
  }

  if (!response.ok) {
    throw new Error(result.error || `Conversion failed (${response.status}).`);
  }
  return result;
}
