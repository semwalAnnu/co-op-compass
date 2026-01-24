'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ExternalLink, Trash2, Edit2 } from 'lucide-react';
import { useState } from 'react';

interface Application {
  id: string;
  content: string; // Role
  company: string;
  url: string;
  logo?: string;
}

interface JobCardContentProps {
  application: Application;
  onDelete: () => void;
  onEdit: () => void;
  style?: React.CSSProperties;
  isOverlay?: boolean;
}

export function JobCardContent({ 
  application, 
  onDelete, 
  onEdit, 
  style,
  isOverlay 
}: JobCardContentProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <div
      style={style}
      className={`
        group relative flex flex-col gap-3 rounded-lg border bg-card p-4 transition-all duration-200
        ${isOverlay 
          ? 'shadow-2xl ring-2 ring-primary/20 rotate-1 cursor-grabbing' 
          : 'shadow-sm hover:shadow-md cursor-grab hover:-translate-y-0.5'
        }
      `}
      onClick={(e) => {
        // Prevent edit modal when clicking links or buttons
        if ((e.target as HTMLElement).closest('button, a')) return;
        onEdit();
      }}
    >
      {/* Header: Company Icon & Name */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-md bg-secondary/50 text-xs font-bold text-secondary-foreground overflow-hidden shrink-0 border border-border/50">
            {application.logo && !imageError ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img 
                src={application.logo} 
                alt={application.company} 
                className="h-full w-full object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              application.company.charAt(0).toUpperCase()
            )}
          </div>
          <span className="text-xs font-medium text-muted-foreground line-clamp-1 tracking-tight">
            {application.company}
          </span>
        </div>
        
        {/* Actions (visible on hover) */}
        <div className={`flex items-center gap-1 transition-opacity duration-200 ${isOverlay ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
           <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            aria-label="Edit application"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
            aria-label="Delete application"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Content: Role */}
      <div>
        <h4 className="font-semibold text-sm text-card-foreground leading-tight line-clamp-2 tracking-tight">
          {application.content}
        </h4>
      </div>

      {/* Footer: Link */}
      <div className="pt-1">
        <a
          href={application.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={e => e.stopPropagation()}
          className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground hover:text-primary transition-colors"
        >
          <ExternalLink className="h-3 w-3" />
          View Posting
        </a>
      </div>
    </div>
  );
}

interface JobCardProps {
  application: Application;
  onDelete: () => void;
  onEdit: () => void;
}

export default function JobCard({ 
  application, 
  onDelete, 
  onEdit,
}: JobCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: application.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1, // Dim the original card while dragging
    zIndex: isDragging ? 999 : 'auto',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
    >
       <JobCardContent 
          application={application} 
          onDelete={onDelete} 
          onEdit={onEdit} 
          isOverlay={false}
        />
    </div>
  );
}