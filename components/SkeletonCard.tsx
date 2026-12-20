import React from "react";

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-stone-200 overflow-hidden animate-pulse">
      {/* Image skeleton - 4:3 aspect ratio */}
      <div className="relative w-full pb-[75%] bg-stone-200">
        <div className="absolute inset-0 bg-gradient-to-r from-stone-200 via-stone-100 to-stone-200 animate-shimmer" />
      </div>

      {/* Content skeleton */}
      <div className="p-4 space-y-3">
        {/* Title */}
        <div className="h-5 bg-stone-200 rounded w-3/4" />
        
        {/* Location */}
        <div className="h-4 bg-stone-200 rounded w-1/2" />
        
        {/* Features */}
        <div className="flex gap-2">
          <div className="h-3 bg-stone-200 rounded w-16" />
          <div className="h-3 bg-stone-200 rounded w-16" />
          <div className="h-3 bg-stone-200 rounded w-16" />
        </div>
        
        {/* Pricing section */}
        <div className="pt-3 border-t border-stone-200 flex items-center justify-between">
          <div className="h-6 bg-stone-200 rounded w-24" />
          <div className="h-8 bg-stone-200 rounded w-20" />
        </div>
      </div>
    </div>
  );
}
