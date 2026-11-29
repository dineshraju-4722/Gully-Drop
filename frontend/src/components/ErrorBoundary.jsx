import React, { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
export class ErrorBoundary extends Component {
    state = {
        hasError: false,
        error: null,
    };
    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }
    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary caught error:', error, errorInfo);
    }
    handleReset = () => {
        localStorage.clear();
        this.setState({ hasError: false, error: null });
        window.location.href = '/login';
    };
    render() {
        if (this.state.hasError) {
            return (<div className="min-h-screen bg-[#FAFBF9] flex flex-col items-center justify-center p-6 text-[#0E1F17] text-center">
          <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-[#E2E8E4] shadow-sm space-y-4">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6"/>
            </div>
            <div className="font-mono text-xs font-bold text-rose-700">HTTP 500 — RENDER INTERRUPTION</div>
            <h1 className="font-display text-xl font-bold">Something Interrupted Rendering</h1>
            <p className="text-xs text-[#4A5D54] leading-relaxed">
              {this.state.error?.message || 'An unexpected rendering error occurred.'}
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <button onClick={this.handleReset} className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer">
                <RotateCcw className="w-4 h-4"/>
                <span>Clear Session &amp; Reload</span>
              </button>
              <a href="/" className="w-full py-2 px-4 border border-[#E2E8E4] rounded-xl text-xs font-semibold text-[#0E1F17]">
                Return to Home
              </a>
            </div>
          </div>
        </div>);
        }
        return this.props.children;
    }
}
