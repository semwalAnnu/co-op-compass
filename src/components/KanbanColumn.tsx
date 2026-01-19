'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Inbox, ClipboardList, Loader2, CheckCircle2 } from 'lucide-react';
import JobCard from './JobCard';
import type { Card } from '@/types/User';

interface Application {
  id: string;
  content: string;
  company: string;
  url: string;
  logo?: string;
}

interface Column {
  id: string;
  title: string;
  applications: Application[];
}

interface KanbanColumnProps {
  column: Column;
  applications: Application[];
  onDeleteCard: (cardId: string) => void | Promise<void>;
  onEditCard: (card: Card) => void;
  mapColumnIdToCardStatus: (columnId: string) => Card['status'];
  userId: string;
}

export default function KanbanColumn({
  column,
  applications,
  onDeleteCard,
  onEditCard,
  mapColumnIdToCardStatus,
  userId
}: KanbanColumnProps) {
  const { setNodeRef } = useDroppable({
    id: column.id,
  });

  const getIcon = () => {
    switch (column.id) {
      case 'TO_APPLY':
        return <ClipboardList className="w-4 h-4 text-muted-foreground" />;
      case 'IN_PROGRESS':
        return <Loader2 className="w-4 h-4 text-blue-500" />;
      case 'COMPLETED':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      default:
        return null;
    }
  };

  return (
    <div
      ref={setNodeRef}
      className="flex flex-col h-full bg-secondary/20 backdrop-blur-md rounded-xl border border-border/40 shadow-sm"
    >
      <div className="p-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
           <div className="p-1.5 rounded-md bg-background shadow-sm border border-border/50">
             {getIcon()}
           </div>
           <h3 className="font-semibold text-sm text-foreground tracking-tight">{column.title}</h3>
        </div>
        <span className="inline-flex items-center justify-center rounded-full bg-background px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-gray-500/10 shadow-sm">
          {applications.length}
        </span>
      </div>

      <div className="flex-1 p-3 overflow-y-auto min-h-[150px]">
        {applications.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[120px] text-muted-foreground/40 border-2 border-dashed border-border/30 rounded-lg bg-background/20">
            <Inbox className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-xs font-medium uppercase tracking-widest opacity-60">Empty</p>
          </div>
        ) : (
          <SortableContext items={applications.map(a => a.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {applications.map(application => (
                <JobCard
                  key={application.id}
                  application={application}
                  onDelete={() => onDeleteCard(application.id)}
                  onEdit={() => {
                     const cardToEdit: Card = {
                        id: application.id,
                        userId: userId,
                        company: application.company,
                        role: application.content,
                        url: application.url,
                        status: mapColumnIdToCardStatus(column.id)
                     };
                     onEditCard(cardToEdit);
                  }}
                />
              ))}
            </div>
          </SortableContext>
        )}
      </div>
    </div>
  );
}