'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ExternalLink, Trash2, Edit2 } from 'lucide-react';
import { useState } from 'react';

interface Application {
  id: string;
  content: string;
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
        group relative flex flex-col gap-2.5 rounded-lg border bg-card p-3.5 transition-all duration-200
        ${isOverlay
          ? 'shadow-xl shadow-primary/5 ring-1 ring-copper/20 rotate-[1.5deg] cursor-grabbing scale-[1.02]'
          : 'border-border/40 hover:border-border/80 cursor-grab hover:shadow-md hover:shadow-black/5 hover:-translate-y-px'
        }
      `}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button, a')) return;
        onEdit();
      }}
    >
      {/* Company Row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative flex h-7 w-7 items-center justify-center rounded-md bg-secondary/60 text-[10px] font-semibold text-secondary-foreground overflow-hidden shrink-0 border border-border/30">
            {application.logo && !imageError ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={application.logo}
                alt={application.company}
                className="h-full w-full object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <span className="text-copper/80">{application.company.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <span className="text-xs text-muted-foreground truncate">
            {application.company}
          </span>
        </div>

        {/* Actions */}
        <div className={`flex items-center gap-0.5 transition-opacity duration-150 ${isOverlay ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            aria-label="Edit application"
          >
            <Edit2 className="h-3 w-3" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
            aria-label="Delete application"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Role Title */}
      <h4 className="font-medium text-sm leading-snug line-clamp-2 tracking-tight">
        {application.content}
      </h4>

      {/* Link */}
      <a
        href={application.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={e => e.stopPropagation()}
        className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.1em] text-muted-foreground/70 hover:text-copper transition-colors w-fit"
      >
        <ExternalLink className="h-2.5 w-2.5" />
        View Posting
      </a>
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
    opacity: isDragging ? 0.25 : 1,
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
