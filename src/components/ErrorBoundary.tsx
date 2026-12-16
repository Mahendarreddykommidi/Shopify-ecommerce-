import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(readable) as { error?: string; operationType?: string };
      if (parsed.error) readable = `${parsed.operationType ? `${parsed.operationType}: ` : ''}${parsed.error}`;
    } catch {
      // Plain text error
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error): void {
    console.error('Application boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6F7F8] p-6">
          <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-xl p-8">
            <h1 className="text-xl font-semibold text-[#111315] mb-2">Something went wrong</h1>
            <p className="text-sm text-[#5C6470] mb-6 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-4 py-2 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] transition-colors cursor-pointer"
            >
              Return home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
