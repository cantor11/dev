import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ViewFallback } from '@/components/errors/ViewFallback';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  failed: boolean;
}

/**
 * Last line of defence around each lazy view (3D page, classic page): a chunk
 * that fails to download or a render error shows a way forward instead of a
 * blank page. Keyed by the app phase, so switching views starts clean.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[portfolio] view failed to render', error, info.componentStack);
  }

  private reset = () => this.setState({ failed: false });

  render() {
    if (this.state.failed) return <ViewFallback onReset={this.reset} />;
    return this.props.children;
  }
}
