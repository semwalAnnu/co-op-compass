'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ClipboardList, Loader2, CheckCircle2, Compass } from 'lucide-react';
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

const COLUMN_STYLES: Record<string, { icon: typeof ClipboardList; color: string; dotColor: string }> = {
  TO_APPLY: {
    icon: ClipboardList,
    color: 'text-copper',
    dotColor: 'bg-copper',
  },
  IN_PROGRESS: {
    icon: Loader2,
    color: 'text-ocean',
    dotColor: 'bg-ocean',
  },
  COMPLETED: {
    icon: CheckCircle2,
    color: 'text-sage',
    dotColor: 'bg-sage',
  },
};

export default function KanbanColumn({
  column,
  applications,
  onDeleteCard,
  onEditCard,
  mapColumnIdToCardStatus,
  userId
}: KanbanColumnProps) {
  const { setNodeRef } = useDroppable({ id: column.id });

  const style = COLUMN_STYLES[column.id] || COLUMN_STYLES.TO_APPLY;
  const Icon = style.icon;

  return (
    <div
      ref={setNodeRef}
      className="flex flex-col h-full rounded-xl border border-border/40 bg-card/30 backdrop-blur-sm"
    >
      {/* Column Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`w-2 h-2 rounded-full ${style.dotColor}`} />
          <h3 className="font-semibold text-sm tracking-tight">{column.title}</h3>
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {applications.length}
        </span>
      </div>

      {/* Cards Area */}
      <div className="flex-1 px-3 pb-3 overflow-y-auto min-h-[150px]">
        {applications.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[140px] border border-dashed border-border/40 rounded-lg bg-background/20">
            <Compass className="w-5 h-5 text-muted-foreground/20 mb-2" />
            <p className="text-[10px] font-mono uppercase tracking-[0.15em] text-muted-foreground/30">
              No applications
            </p>
          </div>
        ) : (
          <SortableContext items={applications.map(a => a.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2.5">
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
