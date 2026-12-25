"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "dark" | "gold" | "3d" | "stat" | "listing" | "widget";
  hover?: boolean;
  glow?: boolean;
  float?: boolean;
  onClick?: () => void;
}

export function GlassCard({
  children,
  className,
  variant = "default",
  hover = true,
  glow = false,
  float = false,
  onClick,
}: GlassCardProps) {
  const baseClasses = {
    default: "glass-card",
    dark: "glass-card-dark",
    gold: "glass-card-gold",
    "3d": "glass-card-3d",
    stat: "glass-stat-card",
    listing: "glass-listing-card",
    widget: "glass-dashboard-widget",
  };

  return (
    <div
      className={cn(
        baseClasses[variant],
        {
          "cursor-pointer": onClick,
          "glass-glow": glow,
          "glass-float": float,
        },
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

interface GlassButtonProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "primary";
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}

export function GlassButton({
  children,
  className,
  variant = "default",
  onClick,
  disabled,
  type = "button",
}: GlassButtonProps) {
  const baseClass = variant === "primary" ? "glass-button-primary" : "glass-button";

  return (
    <button
      type={type}
      className={cn(baseClass, { "opacity-50 cursor-not-allowed": disabled }, className)}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

interface GlassInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  className?: string;
}

export function GlassInput({ className, ...props }: GlassInputProps) {
  return <input className={cn("glass-input", className)} {...props} />;
}

interface GlassBadgeProps {
  children: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
}

export function GlassBadge({ children, className, icon }: GlassBadgeProps) {
  return (
    <span className={cn("glass-badge", className)}>
      {icon}
      {children}
    </span>
  );
}

interface GlassNavProps {
  children: React.ReactNode;
  className?: string;
}

export function GlassNav({ children, className }: GlassNavProps) {
  return <nav className={cn("glass-nav", className)}>{children}</nav>;
}

interface GlassModalProps {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

export function GlassModal({ children, isOpen, onClose, className }: GlassModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 glass-modal-backdrop"
      onClick={onClose}
    >
      <div className={cn("glass-modal", className)} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

interface GlassSearchBarProps {
  children: React.ReactNode;
  className?: string;
}

export function GlassSearchBar({ children, className }: GlassSearchBarProps) {
  return <div className={cn("glass-search-bar", className)}>{children}</div>;
}
