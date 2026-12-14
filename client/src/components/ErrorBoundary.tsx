import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, Card } from './ui';

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught render error:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
        <Card className="max-w-md space-y-3 text-center">
          <h1 className="text-xl font-bold">Something went wrong</h1>
          <p className="text-sm text-slate-600">
            An unexpected error occurred while displaying this page.
          </p>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </Card>
      </div>
    );
  }
}
