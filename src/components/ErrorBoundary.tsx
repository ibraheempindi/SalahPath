import React, { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary caught:', error);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-[#FAF8F4] px-6 py-12">
          <div className="max-w-md w-full rounded-2xl border border-[#E4DFD5] bg-white p-8 text-center">
            <h1 className="text-xl font-bold text-[#17211F]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#52635E]">
              Your local learning progress is safe. Reload to continue your prayer journey.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 h-12 w-full rounded-xl btn-tactile-emerald text-sm font-semibold"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
