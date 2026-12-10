import { act, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useTurnstile } from '@/hooks/useTurnstile';

it('retries a failed script load and obtains a fresh token on submit', async () => {
  let getToken!: ReturnType<typeof useTurnstile>['getToken'];
  function ContactChallenge() {
    const challenge = useTurnstile('es', 'light', 'test-public-key');
    getToken = challenge.getToken;
    return <div ref={challenge.containerRef} />;
  }

  const { unmount } = render(<ContactChallenge />);
  const script = () => document.querySelector('script[src*="/turnstile/"]');
  expect(script()).toBeNull();

  const failedSubmission = getToken();
  const first = script();
  expect(first).not.toBeNull();
  await act(async () => { first?.dispatchEvent(new Event('error')); });
  await expect(failedSubmission).resolves.toBeNull();
  expect(script()).toBeNull();

  const submission = getToken();
  const retried = script();
  expect(retried).not.toBeNull();

  let tokenCallback: ((token: string) => void) | undefined;
  const widget: NonNullable<Window['turnstile']> = {
    render: (_container, options) => {
      tokenCallback = options.callback;
      return 'widget-id';
    },
    execute: vi.fn(() => tokenCallback?.('fresh-token')),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  window.turnstile = widget;
  try {
    await act(async () => { retried?.dispatchEvent(new Event('load')); });
    await expect(submission).resolves.toBe('fresh-token');
    expect(widget.execute).toHaveBeenCalledWith('widget-id');
    unmount();
    expect(widget.remove).toHaveBeenCalledWith('widget-id');
  } finally {
    delete window.turnstile;
    retried?.remove();
  }
});
