'use client';

import { useUser } from "@clerk/nextjs";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Search, Layers, TrendingUp, CheckCircle } from 'lucide-react';
import KanbanBoard from "@/components/KanbanBoard";
import UrlInput from "@/components/UrlInput";
import EditJobModal from "@/components/EditJobModal";
import SkeletonColumn from "@/components/SkeletonColumn";
import ErrorBoundary from "@/components/ErrorBoundary";
import type { Card } from '@/types/User';

const COLUMNS = [
  { id: 'TO_APPLY', title: 'To Apply', status: 'TO_APPLY' as const },
  { id: 'IN_PROGRESS', title: 'In Progress', status: 'IN_PROGRESS' as const },
  { id: 'COMPLETED', title: 'Completed', status: 'COMPLETED' as const },
];

async function fetchCards(): Promise<Card[]> {
  const response = await fetch('/api/cards');
  if (!response.ok) {
    throw new Error(`Failed to fetch cards: ${response.status}`);
  }
  return response.json();
}

async function addCard(newCard: Card): Promise<Card> {
  const response = await fetch('/api/cards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newCard),
  });
  if (!response.ok) {
    throw new Error(`Failed to add card: ${response.status}`);
  }
  return response.json();
}

async function updateCard(updatedCard: Card): Promise<Card> {
  const response = await fetch(`/api/cards/${updatedCard.userId}/${updatedCard.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updatedCard),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to update card: ${response.status}`);
  }
  return response.json();
}

async function deleteCard(cardId: string, userId: string): Promise<void> {
  const response = await fetch(`/api/cards/${userId}/${cardId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to delete card: ${response.status}`);
  }
}

export default function DashboardPage() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: cards = [], isLoading } = useQuery<Card[], Error>({
    queryKey: ['cards'],
    queryFn: fetchCards,
    enabled: !!user,
    refetchOnWindowFocus: false,
    staleTime: 60000,
  });

  const addMutation = useMutation<Card, Error, Card, { previousCards: Card[] | undefined }>({
    mutationFn: addCard,
    onMutate: async (newCard) => {
      await queryClient.cancelQueries({ queryKey: ['cards'] });
      const previousCards = queryClient.getQueryData<Card[]>(['cards']);
      queryClient.setQueryData<Card[]>(['cards'], (old) => [newCard, ...(old ?? [])]);
      return { previousCards };
    },
    onSuccess: (savedCard) => {
      toast.success('Job added successfully');
      queryClient.setQueryData<Card[]>(['cards'], (old) =>
        old?.map(c => c.id === savedCard.id ? savedCard : c) ?? [savedCard]
      );
    },
    onError: (err, newCard, context) => {
      toast.error('Failed to add job. Please try again.');
      if (context?.previousCards) {
        queryClient.setQueryData<Card[]>(['cards'], context.previousCards);
      }
    },
  });

  const updateMutation = useMutation<Card, Error, Card, { previousCards: Card[] | undefined }>({
    mutationFn: updateCard,
    onMutate: async (updatedCard) => {
      await queryClient.cancelQueries({ queryKey: ['cards'] });
      const previousCards = queryClient.getQueryData<Card[]>(['cards']);
      queryClient.setQueryData<Card[]>(['cards'], (old) =>
        old?.map((card) => (card.id === updatedCard.id ? updatedCard : card))
      );
      return { previousCards };
    },
    onSuccess: (savedCard) => {
      toast.success('Job updated successfully');
      queryClient.setQueryData<Card[]>(['cards'], (old) =>
        old?.map((card) => (card.id === savedCard.id ? savedCard : card))
      );
    },
    onError: (err, updatedCard, context) => {
      toast.error('Failed to update job. Please try again.');
      if (context?.previousCards) {
        queryClient.setQueryData<Card[]>(['cards'], context.previousCards);
      }
    },
  });

  const deleteMutation = useMutation<void, Error, string, { previousCards: Card[] | undefined }>({
    mutationFn: (cardId) => deleteCard(cardId, user!.id),
    onMutate: async (cardId) => {
      await queryClient.cancelQueries({ queryKey: ['cards'] });
      const previousCards = queryClient.getQueryData<Card[]>(['cards']);
      queryClient.setQueryData<Card[]>(['cards'], (old) =>
        old?.filter((card) => card.id !== cardId)
      );
      return { previousCards };
    },
    onSuccess: () => {
      toast.success('Job deleted successfully');
    },
    onError: (err, cardId, context) => {
      toast.error('Failed to delete job. Please try again.');
      if (context?.previousCards) {
        queryClient.setQueryData<Card[]>(['cards'], context.previousCards);
      }
    },
  });

  const handleAddJob = (jobData: {
    role: string;
    company: string;
    url: string;
    location?: string;
    deadline?: string;
    status: Card['status'];
    companyLogo?: string;
  }) => {
    if (!user) {
      toast.error("You must be logged in to add a job.");
      return;
    }
    const newCard: Card = {
      id: crypto.randomUUID(),
      userId: user.id,
      ...jobData,
    };
    addMutation.mutate(newCard);
  };

  const handleUpdateCard = (updatedCard: Card) => {
    if (!user || updatedCard.userId !== user.id) return;
    updateMutation.mutate(updatedCard);
  };

  const handleDeleteCard = (cardId: string) => {
    if (!user) return;
    deleteMutation.mutate(cardId);
  };

  const handleEditCard = (card: Card) => {
    setEditingCard(card);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (updatedCard: Card) => {
    handleUpdateCard(updatedCard);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditingCard(null);
  };

  if (isLoading) {
    return (
      <ErrorBoundary>
      <div className="min-h-screen topo-bg">
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 max-w-[1400px] relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <SkeletonColumn />
            <SkeletonColumn />
            <SkeletonColumn />
          </div>
        </main>
      </div>
      </ErrorBoundary>
    );
  }

  const filteredCards = cards.filter(card =>
    card.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
    card.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const inProgressCount = cards.filter((c) => c.status === 'IN_PROGRESS').length;
  const completedCount = cards.filter((c) => c.status === 'COMPLETED').length;

  return (
    <ErrorBoundary>
    <div className="min-h-full topo-bg">
      <main className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-[1400px]">
        {/* Stats Row */}
        <div className="mb-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="group rounded-xl border border-border/50 bg-card/60 backdrop-blur-sm p-5 transition-all hover:border-copper/30 hover:bg-card/80">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Total</span>
              <div className="p-1.5 rounded-md bg-copper/10">
                <Layers className="h-3.5 w-3.5 text-copper" />
              </div>
            </div>
            <div className="text-3xl font-semibold tracking-tight">{cards.length}</div>
            <p className="text-xs text-muted-foreground mt-1">applications tracked</p>
          </div>

          <div className="group rounded-xl border border-border/50 bg-card/60 backdrop-blur-sm p-5 transition-all hover:border-ocean/30 hover:bg-card/80">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Active</span>
              <div className="p-1.5 rounded-md bg-ocean/10">
                <TrendingUp className="h-3.5 w-3.5 text-ocean" />
              </div>
            </div>
            <div className="text-3xl font-semibold tracking-tight">{inProgressCount}</div>
            <p className="text-xs text-muted-foreground mt-1">in progress</p>
          </div>

          <div className="group rounded-xl border border-border/50 bg-card/60 backdrop-blur-sm p-5 transition-all hover:border-sage/30 hover:bg-card/80">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Done</span>
              <div className="p-1.5 rounded-md bg-sage/10">
                <CheckCircle className="h-3.5 w-3.5 text-sage" />
              </div>
            </div>
            <div className="text-3xl font-semibold tracking-tight">{completedCount}</div>
            <p className="text-xs text-muted-foreground mt-1">completed</p>
          </div>
        </div>

        {/* Board Header */}
        <div className="flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl tracking-tight">Your Board</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Drag cards between columns to update their status.
              </p>
            </div>
            <div className="flex items-center gap-2 bg-card/60 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-border/50">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Filter by company or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 w-full md:w-[240px] bg-transparent text-sm placeholder:text-muted-foreground/60 focus:outline-none font-body"
              />
            </div>
          </div>

          <UrlInput onAddJob={handleAddJob} />

          <div className="overflow-x-auto pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
            <KanbanBoard
              columns={COLUMNS}
              cards={filteredCards}
              userId={user?.id ?? ''}
              onUpdateCard={handleUpdateCard}
              onEditCard={handleEditCard}
              onDeleteCard={handleDeleteCard}
            />
          </div>
        </div>

        <EditJobModal
          card={editingCard}
          isOpen={isEditModalOpen}
          onClose={handleCloseEditModal}
          onSave={handleSaveEdit}
        />
      </main>
    </div>
    </ErrorBoundary>
  );
}
