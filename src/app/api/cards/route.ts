import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import type { Card } from '@/types/User';
import { logger } from '@/lib/logger';
import { makeWorkerRequest } from '@/lib/worker-client';

// POST - Create a new card
export async function POST(req: NextRequest) {
  const authResult = await auth();
  if (!authResult.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const userId = authResult.userId;

  try {
    const cardData = await req.json();
    const now = new Date().toISOString();
    const cardToSave: Card = {
      ...cardData,
      userId: userId,
      id: cardData.id || crypto.randomUUID(),
      createdAt: now,
      statusChangedAt: now,
    };
    logger.info('[API Route /cards] Authorized. Creating card for user:', { userId, cardId: cardToSave.id });
    // Cast to any or Record<string, unknown> to satisfy the strict signature if needed, or rely on structural typing
    return makeWorkerRequest('/cards', 'POST', cardToSave as unknown as Record<string, unknown>);
  } catch (error) {
    logger.error("[API Route /cards] Error processing POST request:", { userId, error });
    return NextResponse.json({ error: 'Invalid request body for POST' }, { status: 400 });
  }
}

// GET - Get all cards for the authenticated user
export async function GET() { 
  const authResult = await auth();
  if (!authResult.userId) {
    logger.error('[API Route /cards] Unauthorized request to GET /api/cards');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const userId = authResult.userId;
  logger.info('[API Route /cards] Authorized. Fetching all cards for user:', { userId });
  return makeWorkerRequest(`/cards/${userId}`, 'GET');
}
