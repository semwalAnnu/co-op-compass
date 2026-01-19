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
            
            // Call the parent handler
            onAddJob({
                role: data.jobTitle || 'Unknown Role',
                company: data.company || 'Unknown Company',
                url: url,
                status: 'TO_APPLY', // Default column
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
        <div className="relative group z-0">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-zinc-200 to-zinc-300 rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
            <form onSubmit={handleSubmit} className="relative flex items-center bg-card rounded-lg border shadow-sm p-1">
                <div className="pl-3 text-muted-foreground">
                    <LinkIcon className="w-5 h-5" />
                </div>
                <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste a job posting URL (LinkedIn, Indeed, etc.)..."
                    className="flex-1 px-3 py-3 bg-transparent border-none text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-0 text-foreground"
                    required
                    disabled={isLoading}
                />
                <button
                    type="submit"
                    disabled={isLoading || !url}
                    className="px-4 py-2 m-1 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    {isLoading ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Extracting...</span>
                        </>
                    ) : (
                        <>
                            <Plus className="w-4 h-4" />
                            <span>Add Job</span>
                        </>
                    )}
                </button>
            </form>
        </div>
    );
}