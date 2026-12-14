import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFBF7] dark:bg-[#120F0D] text-[#1C1917] dark:text-[#F5F0EB] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-8 shadow-sm">
            <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-2">Application Recovery</p>
            <h1 className="font-display text-2xl font-bold tracking-tight mb-3">
              Something interrupted this view
            </h1>
            <p className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#EA580C] text-white hover:bg-[#C2410C] transition-colors cursor-pointer"
            >
              Restore Study Hub
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
