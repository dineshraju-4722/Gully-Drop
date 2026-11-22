import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-slate-100 text-center">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 font-bold text-2xl shadow-inner">
            GD
          </div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">GullyDrop Platform</h1>
          <p className="text-sm text-slate-500 mt-2">
            Hyperlocal Crowd-Sourced Commuter Delivery
          </p>
          <div className="mt-6 p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-800 text-xs text-left">
            <span className="font-semibold block mb-1">Status: React 19 + TypeScript + Vite + Tailwind CSS Active</span>
            Connected to Spring Boot 3.4+ Backend on port 8082
          </div>
        </div>
      </div>
    </BrowserRouter>
  );
};

export default App;
