import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { env } from '../../env.mjs';

export async function makeWorkerRequest(
  path: string, 
  method: string, 
  body?: Record<string, unknown>
) {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'x-api-secret': env.API_SECRET,
  };

  const baseUrl = env.WORKER_URL.endsWith('/') ? env.WORKER_URL.slice(0, -1) : env.WORKER_URL;
  const url = `${baseUrl}${path}`;
  
  logger.info(`[Worker Client] Request:`, { 
    url, 
    method, 
    bodyIsPresent: !!body,
    secretPresent: !!env.API_SECRET,
    secretLength: env.API_SECRET?.length
  });

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const responseText = await response.text();

    if (!response.ok) {
      logger.error(`[Worker Client] Request failed:`, {
        url,
        method,
        status: response.status,
        statusText: response.statusText,
      });
      
      const errorJsonPayload = { error: `Worker error: ${response.status} ${response.statusText}` };
      try {
        const parsed = JSON.parse(responseText);
        if (parsed?.error) {
            errorJsonPayload.error = parsed.error;
        }
      } catch { /* ignore non-json error bodies */ }
      
      return NextResponse.json(errorJsonPayload, { status: response.status });
    }

    try {
      const data = JSON.parse(responseText);
      return NextResponse.json(data, { status: response.status });
    } catch {
      logger.error('[Worker Client] Invalid JSON response:', { responseText });
      return NextResponse.json(
        { error: 'Worker returned invalid JSON' }, 
        { status: 502 }
      );
    }

  } catch (error) {
    logger.error('[Worker Client] Network error:', { 
      url, 
      method, 
      errorMessage: error instanceof Error ? error.message : 'Unknown' 
    });
    return NextResponse.json(
      { error: 'Failed to communicate with backend service.' },
      { status: 502 }
    );
  }
}
