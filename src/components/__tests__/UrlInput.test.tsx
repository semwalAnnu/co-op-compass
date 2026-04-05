import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UrlInput from '../UrlInput';

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('UrlInput', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('renders the URL input field and submit button', () => {
    render(<UrlInput onAddJob={vi.fn()} />);
    expect(screen.getByPlaceholderText(/paste a job posting url/i)).toBeInTheDocument();
    expect(screen.getByText('Add Job')).toBeInTheDocument();
  });

  it('disables submit button when URL is empty', () => {
    render(<UrlInput onAddJob={vi.fn()} />);
    const button = screen.getByText('Add Job').closest('button')!;
    expect(button).toBeDisabled();
  });

  it('enables submit button when URL is provided', async () => {
    const user = userEvent.setup();
    render(<UrlInput onAddJob={vi.fn()} />);
    const input = screen.getByPlaceholderText(/paste a job posting url/i);
    await user.type(input, 'https://example.com/job');
    const button = screen.getByText('Add Job').closest('button')!;
    expect(button).not.toBeDisabled();
  });

  it('calls the extraction API and onAddJob on form submit', async () => {
    const user = userEvent.setup();
    const onAddJob = vi.fn();

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        jobTitle: 'Frontend Developer',
        company: 'Test Inc',
        logo: 'https://example.com/logo.png',
      }),
    }));

    render(<UrlInput onAddJob={onAddJob} />);
    const input = screen.getByPlaceholderText(/paste a job posting url/i);
    await user.type(input, 'https://example.com/job');

    const button = screen.getByText('Add Job').closest('button')!;
    await user.click(button);

    expect(globalThis.fetch).toHaveBeenCalledWith('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com/job' }),
    });

    expect(onAddJob).toHaveBeenCalledWith({
      role: 'Frontend Developer',
      company: 'Test Inc',
      url: 'https://example.com/job',
      status: 'TO_APPLY',
      companyLogo: 'https://example.com/logo.png',
    });
  });

  it('uses fallback values when API returns no data', async () => {
    const user = userEvent.setup();
    const onAddJob = vi.fn();

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    }));

    render(<UrlInput onAddJob={onAddJob} />);
    const input = screen.getByPlaceholderText(/paste a job posting url/i);
    await user.type(input, 'https://example.com/job');

    const button = screen.getByText('Add Job').closest('button')!;
    await user.click(button);

    expect(onAddJob).toHaveBeenCalledWith({
      role: 'Unknown Role',
      company: 'Unknown Company',
      url: 'https://example.com/job',
      status: 'TO_APPLY',
      companyLogo: undefined,
    });
  });

  it('shows error toast when API request fails', async () => {
    const user = userEvent.setup();
    const onAddJob = vi.fn();
    const { toast } = await import('sonner');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
    }));

    render(<UrlInput onAddJob={onAddJob} />);
    const input = screen.getByPlaceholderText(/paste a job posting url/i);
    await user.type(input, 'https://example.com/job');

    const button = screen.getByText('Add Job').closest('button')!;
    await user.click(button);

    expect(onAddJob).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
  });
});
