'use client';

import { useUser } from "@clerk/nextjs";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Search } from 'lucide-react';
import KanbanBoard from "@/components/KanbanBoard";
import UrlInput from "@/components/UrlInput";
import EditJobModal from "@/components/EditJobModal";
import SkeletonColumn from "@/components/SkeletonColumn";
import type { Card } from '@/types/User';

// Define column configuration
const COLUMNS = [
  { id: 'TO_APPLY', title: 'To Apply', status: 'TO_APPLY' as const },
  { id: 'IN_PROGRESS', title: 'In Progress', status: 'IN_PROGRESS' as const },
  { id: 'COMPLETED', title: 'Completed', status: 'COMPLETED' as const },
];

// ... (fetch functions remain same)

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

  // ... (mutations remain same)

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
      // Update the cache with the actual saved card from server (e.g. ensuring consistent data)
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
    // Removed onSettled to avoid KV race condition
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
      <div className="min-h-screen bg-[#f8fafc]">
        <main className="container mx-auto px-6 py-8">
          <div className="flex space-x-4 overflow-x-auto">
            <SkeletonColumn />
            <SkeletonColumn />
            <SkeletonColumn />
          </div>
        </main>
      </div>
    );
  }

  const filteredCards = cards.filter(card => 
    card.company.toLowerCase().includes(searchQuery.toLowerCase()) || 
    card.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-full bg-background relative overflow-hidden">
       {/* Background Decoration */}
       <div className="absolute inset-0 z-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-background to-background" />

       <main className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-[1600px]">
        {/* Command Center Header */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-card/50 backdrop-blur-sm p-6 shadow-sm transition-all hover:shadow-md hover:border-primary/20 group">
            <div className="flex flex-row items-center justify-between space-y-0 pb-2">
              <h3 className="tracking-tight text-sm font-medium text-muted-foreground group-hover:text-primary transition-colors">Total Applications</h3>
              <div className="p-2 bg-secondary/50 rounded-full">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
            </div>
            <div className="text-3xl font-bold tracking-tight">{cards.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Active job trackings
            </p>
          </div>
          <div className="rounded-xl border bg-card/50 backdrop-blur-sm p-6 shadow-sm transition-all hover:shadow-md hover:border-blue-500/20 group">
            <div className="flex flex-row items-center justify-between space-y-0 pb-2">
              <h3 className="tracking-tight text-sm font-medium text-muted-foreground group-hover:text-blue-500 transition-colors">In Progress</h3>
              <div className="p-2 bg-blue-500/10 rounded-full">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  className="h-4 w-4 text-blue-500"
                >
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              </div>
            </div>
            <div className="text-3xl font-bold tracking-tight">
              {cards.filter((c) => c.status === 'IN_PROGRESS').length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Interviews & Assessments
            </p>
          </div>
          <div className="rounded-xl border bg-card/50 backdrop-blur-sm p-6 shadow-sm transition-all hover:shadow-md hover:border-green-500/20 group">
            <div className="flex flex-row items-center justify-between space-y-0 pb-2">
              <h3 className="tracking-tight text-sm font-medium text-muted-foreground group-hover:text-green-500 transition-colors">Completed</h3>
               <div className="p-2 bg-green-500/10 rounded-full">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  className="h-4 w-4 text-green-500"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
               </div>
            </div>
            <div className="text-3xl font-bold tracking-tight">
              {cards.filter((c) => c.status === 'COMPLETED').length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Offers & Rejections
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Board</h2>
              <p className="text-muted-foreground mt-1">
                Manage your applications and track your progress.
              </p>
            </div>
            <div className="flex items-center gap-3 bg-card p-1.5 rounded-lg border shadow-sm">
              <Search className="h-4 w-4 text-muted-foreground ml-2" />
              <input
                type="text"
                placeholder="Filter jobs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 w-full md:w-[250px] bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none"
              />
            </div>
          </div>
          
          <div className="w-full">
            <UrlInput onAddJob={handleAddJob} />
          </div>

          <div className="overflow-x-auto pb-4">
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
  );
}