import { Component } from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';
import Button from './Button';
import GlassCard from './GlassCard';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center px-4 py-12">
          <GlassCard strong className="max-w-md w-full text-center p-8">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <AlertOctagon className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-slate-800">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-600">
              We hit an unexpected snag while rendering this page.
            </p>
            <p className="mt-2 rounded-xl bg-slate-100/80 px-3 py-2 text-xs text-slate-500">
              {this.state.errorMessage}
            </p>
            <div className="mt-6">
              <Button icon={RotateCcw} onClick={this.handleReload} fullWidth>
                Return to Home
              </Button>
            </div>
          </GlassCard>
        </div>
      );
    }

    return this.props.children;
  }
}
