'use client';

import { DndContext, closestCorners, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { useState, useEffect } from 'react';
import type { Card } from '@/types/User';
import KanbanColumn from './KanbanColumn';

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
  // mapColumnIdToCardStatus removed as we can derive it or use column config
}

export default function KanbanBoard({
  columns: columnConfigs,
  cards,
  onDeleteCard,
  onUpdateCard,
  onEditCard,
  userId
}: KanbanBoardProps & { userId: string }) { // userId needed for updates

  const [boardColumns, setBoardColumns] = useState<Column[]>([]);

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
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    // const overId = over.id as string; // Unused

    const activeContainer = active.data.current?.sortable.containerId;
    const overContainer = over.data.current?.sortable.containerId || over.id;

    if (activeContainer && overContainer && activeContainer !== overContainer) {
       // Moving between columns
       const activeColumnIndex = boardColumns.findIndex(c => c.id === activeContainer);
       const overColumnIndex = boardColumns.findIndex(c => c.id === overContainer);
       
       if (activeColumnIndex !== -1 && overColumnIndex !== -1) {
          const newColumns = [...boardColumns];
          const activeItems = [...newColumns[activeColumnIndex].applications];
          const overItems = [...newColumns[overColumnIndex].applications];
          
          const activeIndex = activeItems.findIndex(i => i.id === activeId);
          // const overIndex = overItems.length; // Unused

          if (activeIndex !== -1) {
             const [movedItem] = activeItems.splice(activeIndex, 1);
             overItems.push(movedItem); // Simplified: add to end of new column
             
             newColumns[activeColumnIndex].applications = activeItems;
             newColumns[overColumnIndex].applications = overItems;
             
             setBoardColumns(newColumns);
             
             // Update Backend
             const newStatus = columnConfigs.find(c => c.id === overContainer)?.status;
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
    }
  };
  
  // Helper to map column ID to status for child components if needed
  const mapColumnIdToCardStatus = (colId: string) => {
      return columnConfigs.find(c => c.id === colId)?.status || 'TO_APPLY';
  };

  return (
    <DndContext 
      collisionDetection={closestCorners} 
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full min-h-[calc(100vh-280px)] items-start">
        <SortableContext items={boardColumns.map(c => c.id)} strategy={horizontalListSortingStrategy}>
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
        </SortableContext>
      </div>
    </DndContext>
  );
}
