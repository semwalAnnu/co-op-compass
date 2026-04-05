import { type NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import type { Card } from '@/types/User';
import { logger } from '@/lib/logger';
import { makeWorkerRequest } from '@/lib/worker-client';

// PUT - Update a specific card
export async function PUT(req: NextRequest, { params }: { params: Promise<{ userId: string; cardId: string }> }) {
  const authResult = await auth();
  if (!authResult.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const requestingUserId = authResult.userId;
  const { userId: pathUserId, cardId } = await params; 

  if (requestingUserId !== pathUserId) {
    logger.warn(`[API Route /cards/[userId]/[cardId]] Forbidden: User ${requestingUserId} attempted to update card for ${pathUserId}.`);
    return NextResponse.json({ error: 'Forbidden: You can only update your own cards.' }, { status: 403 });
  }

  if (!cardId) { 
    return NextResponse.json({ error: 'Card ID is missing in the path.' }, { status: 400 });
  }
   if (!pathUserId) { 
    return NextResponse.json({ error: 'User ID is missing in the path.' }, { status: 400 });
  }

  try {
    const cardData = await req.json();
    const cardToUpdate: Card = {
      ...cardData,
      userId: pathUserId,
      id: cardId,
      statusChangedAt: new Date().toISOString(),
    };

    logger.info(`[API Route /cards/[userId]/[cardId]] Authorized. Updating card:`, { pathUserId, cardId, cardDataIsPresent: !!cardData });
    // Cast to satisfy Record<string, unknown>
    return makeWorkerRequest(`/cards/${pathUserId}/${cardId}`, 'PUT', cardToUpdate as unknown as Record<string, unknown>);
  } catch (error) {
    logger.error(`[API Route /cards/[userId]/[cardId]] Error processing PUT request (body parse?):`, { pathUserId, cardId, error });
    return NextResponse.json({ error: 'Invalid request body for PUT operation.' }, { status: 400 });
  }
}

// DELETE - Delete a specific card
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ userId: string; cardId: string }> }) {
  const authResult = await auth();
    
  if (!authResult.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const requestingUserId = authResult.userId;
  const { userId: pathUserId, cardId } = await params; 

  if (requestingUserId !== pathUserId) {
    logger.warn(`[API Route /cards/[userId]/[cardId]] Forbidden: User ${requestingUserId} attempted to delete card for ${pathUserId}.`);
    return NextResponse.json({ error: 'Forbidden: You can only delete your own cards.' }, { status: 403 });
  }
  
  if (!cardId) {
    return NextResponse.json({ error: 'Card ID is missing in the path.' }, { status: 400 });
  }
  if (!pathUserId) {
    return NextResponse.json({ error: 'User ID is missing in the path.' }, { status: 400 });
  }

  logger.info(`[API Route /cards/[userId]/[cardId]] Authorized. Deleting card:`, { pathUserId, cardId });
  return makeWorkerRequest(`/cards/${pathUserId}/${cardId}`, 'DELETE');
}