import React from 'react';
import { twMerge } from 'tailwind-merge';

export function TabList({ children, className }) {
  return (
    <div
      className={twMerge(
        'flex items-center flex-nowrap gap-1.5 sm:gap-2 p-1.5 sm:p-2 px-2 sm:px-2.5 scroll-px-2 bg-[#0D1A10]/95 border border-white/10 rounded-[20px] sm:rounded-[24px] overflow-x-auto no-scrollbar shadow-2xl backdrop-blur-xl w-full max-w-full touch-pan-x',
        className
      )}
    >
      {children}
    </div>
  );
}

export function Tab({ active, onClick, icon: Icon, children, badge = null, className }) {
  return (
    <button
      onClick={onClick}
      className={twMerge(
        'flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2.5 min-h-[40px] text-xs sm:text-[13px] font-medium tracking-tight rounded-xl whitespace-nowrap transition-all duration-200 select-none cursor-pointer flex-shrink-0',
        active
          ? 'bg-lime-400 text-neutral-950 font-bold shadow-lg shadow-lime-400/20'
          : 'text-emerald-100/70 hover:text-white hover:bg-white/10',
        className
      )}
    >
      {Icon && <Icon className={twMerge('w-4 h-4 flex-shrink-0', active ? 'text-neutral-950' : 'text-emerald-400/70')} />}
      <span className="whitespace-nowrap">{children}</span>
      {badge && (
        <span
          className={twMerge(
            'hidden 2xl:inline-flex text-[10px] px-2 py-0.5 rounded-full font-mono font-semibold ml-0.5 whitespace-nowrap flex-shrink-0',
            active ? 'bg-neutral-950/20 text-neutral-950' : 'bg-white/10 text-emerald-300'
          )}
        >
          {badge}
        </span>
      )}
    </button>
  );
}
