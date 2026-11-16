import React from 'react';

export default function StatCard({
  title,
  value,
  subtext,
  dotColor = 'bg-slate-300 dark:bg-slate-600',
  trendType = 'neutral', // 'positive' | 'negative' | 'neutral' | 'purple' | 'amber'
  className = ''
}) {
  const getTrendStyle = () => {
    switch (trendType) {
      case 'positive':
        return 'text-emerald-500 dark:text-emerald-400 font-medium';
      case 'negative':
        return 'text-rose-500 dark:text-rose-400 font-medium';
      case 'purple':
        return 'text-purple-500 dark:text-purple-400 font-medium';
      case 'amber':
        return 'text-amber-500 dark:text-amber-400 font-medium';
      default:
        return 'text-slate-500 dark:text-slate-400';
    }
  };

  return (
    <div className={`p-5 rounded-xl border bg-white dark:bg-[#131C2E] border-slate-200/80 dark:border-[#223147] shadow-sm transition-all hover:border-slate-300 dark:hover:border-[#2F425F] ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {title}
        </span>
        <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>
      </div>

      <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mb-2">
        {value}
      </div>

      {subtext && (
        <div className={`text-[12px] ${getTrendStyle()}`}>
          {subtext}
        </div>
      )}
    </div>
  );
}
