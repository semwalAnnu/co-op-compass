import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { JobCardContent } from '../JobCard';

const mockApp = {
  id: 'card-1',
  content: 'Software Engineer',
  company: 'Acme Corp',
  url: 'https://example.com/job',
};

describe('JobCardContent', () => {
  it('renders company name and role', () => {
    render(
      <JobCardContent
        application={mockApp}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />
    );
    expect(screen.getByText('Acme Corp')).toBeInTheDocument();
    expect(screen.getByText('Software Engineer')).toBeInTheDocument();
  });

  it('renders company initial when no logo', () => {
    render(
      <JobCardContent
        application={mockApp}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />
    );
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('renders external link to job posting', () => {
    render(
      <JobCardContent
        application={mockApp}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />
    );
    const link = screen.getByText('View Posting');
    expect(link).toHaveAttribute('href', 'https://example.com/job');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('calls onDelete when delete button clicked', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(
      <JobCardContent
        application={mockApp}
        onDelete={onDelete}
        onEdit={vi.fn()}
      />
    );
    const deleteBtn = screen.getByLabelText('Delete application');
    await user.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledOnce();
  });

  it('calls onEdit when edit button clicked', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(
      <JobCardContent
        application={mockApp}
        onDelete={vi.fn()}
        onEdit={onEdit}
      />
    );
    const editBtn = screen.getByLabelText('Edit application');
    await user.click(editBtn);
    expect(onEdit).toHaveBeenCalledOnce();
  });
});
