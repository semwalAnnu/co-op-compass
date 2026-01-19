'use client';

import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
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
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: column.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="flex flex-col h-full bg-secondary/30 rounded-xl border border-border/50"
    >
      <div className="p-4 flex items-center justify-between sticky top-0 bg-secondary/30 backdrop-blur-sm z-10 rounded-t-xl">
        <h3 className="font-semibold text-sm text-foreground tracking-tight">{column.title}</h3>
        <span className="inline-flex items-center justify-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-gray-500/10">
          {applications.length}
        </span>
      </div>
      
      <div className="flex-1 p-3 overflow-y-auto min-h-[150px]">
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
      </div>
    </div>
  );
}