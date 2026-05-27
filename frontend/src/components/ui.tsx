"use client";

import React, { InputHTMLAttributes, ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'secondary' | 'danger';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', isLoading, children, className = '', ...props }) => {
  return (
    <button 
      className={`btn btn-${variant} ${className} ${isLoading ? 'opacity-75 cursor-not-allowed' : ''}`} 
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? 'Loading...' : children}
    </button>
  );
};

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input: React.FC<InputProps> = ({ label, className = '', ...props }) => {
  return (
    <div className="w-full" style={{ marginBottom: '1rem' }}>
      {label && <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{label}</label>}
      <input className={`input-field ${className}`} {...props} />
    </div>
  );
};

export const Card: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className = '' }) => {
  return (
    <div className={`glass ${className}`} style={{ padding: '2rem' }}>
      {children}
    </div>
  );
};

export const Loader = () => {
  return (
    <div className="flex-center" style={{ padding: '2rem' }}>
      <div className="animate-pulse" style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--primary)' }}></div>
    </div>
  );
};
