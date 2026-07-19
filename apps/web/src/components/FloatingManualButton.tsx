import React, { useState } from 'react';
import { ScanLine } from 'lucide-react';
import { ManualRegisterModal } from './ManualRegisterModal';

export const FloatingManualButton: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-8 right-8 z-50 flex items-center gap-2 px-5 py-3.5 bg-primary text-white rounded-2xl shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 font-medium text-sm"
      >
        <ScanLine size={18} />
        Registro Manual
      </button>
      <ManualRegisterModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
};
