import React, { useEffect, ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}

export function Modal({ isOpen, onClose, children, maxWidth = 'max-w-md' }: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div 
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-900/10 backdrop-blur-xs overflow-y-auto animate-fade-in"
      style={{ margin: 0 }}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className={`bg-white rounded-[32px] w-full ${maxWidth} my-auto max-h-[88vh] flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(42,43,71,0.12)] border border-[#ECE8FD] modal-spring-enter`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
