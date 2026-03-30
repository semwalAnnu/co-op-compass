'use client';

import { useState } from 'react';
import { Plus, Loader2, Link as LinkIcon } from 'lucide-react';
import { toast } from 'sonner';
import type { Card } from '@/types/User';

interface UrlInputProps {
  onAddJob: (jobData: {
    role: string;
    company: string;
    url: string;
    status: Card['status'];
    companyLogo?: string;
  }) => void;
}

export default function UrlInput({ onAddJob }: UrlInputProps) {
    const [url, setUrl] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!url) return;

        setIsLoading(true);
        try {
            const response = await fetch('/api/extract', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            onAddJob({
                role: data.jobTitle || 'Unknown Role',
                company: data.company || 'Unknown Company',
                url: url,
                status: 'TO_APPLY',
                companyLogo: data.logo
            });

            setUrl('');
            toast.success('Job posting extracted and added!');

        } catch (error) {
            console.error('Extraction Error:', error);
            toast.error('Could not extract job details. Please try manually or check the URL.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form
          onSubmit={handleSubmit}
          className="flex items-center bg-card/60 backdrop-blur-sm rounded-lg border border-border/50 p-1.5 transition-all focus-within:border-copper/30 focus-within:shadow-sm focus-within:shadow-copper/5"
        >
            <div className="pl-3 text-muted-foreground/50">
                <LinkIcon className="w-4 h-4" />
            </div>
            <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste a job posting URL to auto-extract details..."
                className="flex-1 px-3 py-2.5 bg-transparent text-sm placeholder:text-muted-foreground/40 focus:outline-none font-body"
                required
                disabled={isLoading}
            />
            <button
                type="submit"
                disabled={isLoading || !url}
                className="px-4 py-2 m-0.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
            >
                {isLoading ? (
                    <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Extracting</span>
                    </>
                ) : (
                    <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Job</span>
                    </>
                )}
            </button>
        </form>
    );
}
