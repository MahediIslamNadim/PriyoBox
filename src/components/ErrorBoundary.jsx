import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('PriyoBox runtime error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#FAF7F2] text-stone-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-2xl font-semibold text-rose-900 mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-stone-600 mb-6">
              An unexpected error occurred while rendering this gift card. Please reload the page to try again.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center rounded-xl bg-rose-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-rose-900 transition-colors"
            >
              Reload Page
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
