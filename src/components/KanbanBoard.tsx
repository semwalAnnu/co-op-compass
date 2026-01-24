'use client';

import { 
  DndContext, 
  closestCorners, 
  DragEndEvent,
  DragStartEvent, 
  DragOverlay,
  useSensor, 
  useSensors, 
  PointerSensor, 
  TouchSensor, 
  KeyboardSensor
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useState, useEffect } from 'react';
import type { Card } from '@/types/User';
import KanbanColumn from './KanbanColumn';
import { JobCardContent } from './JobCard';

interface Application {
  id: string;
  content: string;
  company: string;
  url: string;
  logo?: string;
}

interface ColumnConfig {
  id: string;
  title: string;
  status: Card['status'];
}

interface Column {
  id: string;
  title: string;
  applications: Application[];
}

interface KanbanBoardProps {
  columns: ColumnConfig[];
  cards: Card[];
  onDeleteCard: (cardId: string) => void | Promise<void>;
  onUpdateCard: (card: Card) => void | Promise<void>;
  onEditCard: (card: Card) => void;
  userId: string;
}

export default function KanbanBoard({
  columns: columnConfigs,
  cards,
  onDeleteCard,
  onUpdateCard,
  onEditCard,
  userId
}: KanbanBoardProps) {

  const [boardColumns, setBoardColumns] = useState<Column[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Sensors with activation constraints to allow clicking buttons without dragging
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Sync cards to board columns
  useEffect(() => {
    const newColumns = columnConfigs.map(colConfig => {
      const colCards = cards.filter(c => c.status === colConfig.status);
      return {
        id: colConfig.id,
        title: colConfig.title,
        applications: colCards.map(c => ({
          id: c.id,
          content: c.role,
          company: c.company,
          url: c.url,
          logo: c.companyLogo
        }))
      };
    });
    setBoardColumns(newColumns);
  }, [cards, columnConfigs]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    
    if (!over) return;

    const activeId = active.id as string;
    
    // Find source container
    const activeColumnIndex = boardColumns.findIndex(col => 
      col.applications.some(app => app.id === activeId)
    );
    
    // Find destination container (could be the column itself or an item within it)
    const overContainerId = over.id as string;
    
    // Check if over.id is a column ID directly
    let overColumnIndex = boardColumns.findIndex(col => col.id === overContainerId);

    // If not a column, find which column contains the 'over' item
    if (overColumnIndex === -1) {
      overColumnIndex = boardColumns.findIndex(col => 
        col.applications.some(app => app.id === overContainerId)
      );
    }

    if (activeColumnIndex !== -1 && overColumnIndex !== -1 && activeColumnIndex !== overColumnIndex) {
      const newColumns = [...boardColumns];
      const activeItems = [...newColumns[activeColumnIndex].applications];
      const overItems = [...newColumns[overColumnIndex].applications];
      
      const activeItemIndex = activeItems.findIndex(i => i.id === activeId);
      
      if (activeItemIndex !== -1) {
          const [movedItem] = activeItems.splice(activeItemIndex, 1);
          overItems.push(movedItem); 
          
          newColumns[activeColumnIndex].applications = activeItems;
          newColumns[overColumnIndex].applications = overItems;
          
          setBoardColumns(newColumns);
          
          // Update Backend
          const newStatus = columnConfigs.find(c => c.id === newColumns[overColumnIndex].id)?.status;
          if (newStatus) {
              onUpdateCard({
                  id: movedItem.id,
                  userId,
                  role: movedItem.content,
                  company: movedItem.company,
                  url: movedItem.url,
                  status: newStatus
              });
          }
      }
    }
  };
  
  const mapColumnIdToCardStatus = (colId: string) => {
      return columnConfigs.find(c => c.id === colId)?.status || 'TO_APPLY';
  };

  const getActiveApplication = () => {
    if (!activeId) return null;
    for (const column of boardColumns) {
      const app = column.applications.find(a => a.id === activeId);
      if (app) return app;
    }
    return null;
  };

  const activeApplication = getActiveApplication();

  return (
    <DndContext 
      sensors={sensors}
      collisionDetection={closestCorners} 
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full min-h-[calc(100vh-280px)] items-start">
        {boardColumns.map(column => (
          <KanbanColumn
            key={column.id}
            column={column}
            applications={column.applications}
            onDeleteCard={onDeleteCard}
            onEditCard={onEditCard}
            mapColumnIdToCardStatus={mapColumnIdToCardStatus}
            userId={userId}
          />
        ))}
      </div>
      <DragOverlay>
        {activeApplication ? (
           <JobCardContent 
             application={activeApplication}
             onDelete={() => {}} 
             onEdit={() => {}}
             isOverlay={true}
           />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}