'use client';

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Card } from "@/types/User";

interface EditJobModalProps {
  card: Card | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedCard: Card) => void;
}

export default function EditJobModal({ card, isOpen, onClose, onSave }: EditJobModalProps) {
  const [formData, setFormData] = useState({
    role: '',
    company: '',
    url: '',
    location: '',
    deadline: '',
  });

  useEffect(() => {
    if (card) {
      setFormData({
        role: card.role || '',
        company: card.company || '',
        url: card.url || '',
        location: card.location || '',
        deadline: card.deadline || '',
      });
    }
  }, [card]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!card) return;

    const updatedCard: Card = {
      ...card,
      role: formData.role.trim(),
      company: formData.company.trim(),
      url: formData.url.trim(),
      location: formData.location.trim() || undefined,
      deadline: formData.deadline.trim() || undefined,
    };

    onSave(updatedCard);
    onClose();
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (!card) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-card border-border/60">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Edit Application</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Update the details for this job application.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label htmlFor="role" className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Job Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="role"
              value={formData.role}
              onChange={(e) => handleInputChange('role', e.target.value)}
              placeholder="e.g., Software Engineer Intern"
              required
              className="bg-background/50"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="company" className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Company <span className="text-destructive">*</span>
            </Label>
            <Input
              id="company"
              value={formData.company}
              onChange={(e) => handleInputChange('company', e.target.value)}
              placeholder="e.g., Google"
              required
              className="bg-background/50"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="url" className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Job URL <span className="text-destructive">*</span>
            </Label>
            <Input
              id="url"
              type="url"
              value={formData.url}
              onChange={(e) => handleInputChange('url', e.target.value)}
              placeholder="https://..."
              required
              className="bg-background/50"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="location" className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Location
            </Label>
            <Input
              id="location"
              value={formData.location}
              onChange={(e) => handleInputChange('location', e.target.value)}
              placeholder="e.g., San Francisco, CA"
              className="bg-background/50"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="deadline" className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Deadline
            </Label>
            <Input
              id="deadline"
              value={formData.deadline}
              onChange={(e) => handleInputChange('deadline', e.target.value)}
              placeholder="e.g., December 31, 2025"
              className="bg-background/50"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="border-border/60">
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground">
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
