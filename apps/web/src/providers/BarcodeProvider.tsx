import React, { useEffect, useRef, useCallback } from 'react';
import { useUIStore } from '../store/ui.store';
import { apiClient } from '../api/client';

interface ScanResponse {
  success: boolean;
  type: 'student' | 'staff' | 'unknown';
  action: 'entry' | 'exit';
  name: string;
  group?: string;
  message: string;
  sound: 'success' | 'error' | 'warning';
}

export const BarcodeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const bufferRef = useRef('');
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const { addToast, playScanSound } = useUIStore();

  // Mantener foco perpetuo en el input oculto
  useEffect(() => {
    const maintainFocus = () => {
      if (document.activeElement !== inputRef.current) {
        inputRef.current?.focus();
      }
    };

    const interval = setInterval(maintainFocus, 500);
    document.addEventListener('click', maintainFocus);
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('click', maintainFocus);
    };
  }, []);

  const handleScan = useCallback(async (code: string) => {
    if (!code.trim()) return;

    try {
      const { data } = await apiClient.post<ScanResponse>('/access/scan', { barcode: code });
      
      playScanSound(data.sound);
      
      addToast({
        type: data.sound === 'success' ? 'success' : data.sound === 'warning' ? 'warning' : 'error',
        title: data.action === 'entry' ? 'Entrada Registrada' : 'Salida Registrada',
        message: `${data.name}${data.group ? ` - ${data.group}` : ''}`,
      });

    } catch (error: any) {
      playScanSound('error');
      addToast({
        type: 'error',
        title: 'Error de Escaneo',
        message: error.response?.data?.message || 'Error al procesar el código',
      });
    }
  }, [addToast, playScanSound]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    // Si es Enter, procesar el buffer
    if (e.key === 'Enter') {
      e.preventDefault();
      if (bufferRef.current) {
        handleScan(bufferRef.current);
        bufferRef.current = '';
      }
      return;
    }

    // Ignorar teclas especiales
    if (e.key.length > 1) return;

    // Acumular caracteres
    bufferRef.current += e.key;

    // Reset buffer después de 100ms de inactividad (lectores de código de barras son rápidos)
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      bufferRef.current = '';
    }, 100);
  }, [handleScan]);

  return (
    <>
      {/* Input oculto que captura todo el teclado */}
      <input
        ref={inputRef}
        type="text"
        className="fixed top-0 left-0 w-1 h-1 opacity-0 pointer-events-none"
        autoFocus
        onKeyDown={handleKeyDown}
        onBlur={() => inputRef.current?.focus()}
        aria-hidden="true"
      />
      {children}
    </>
  );
};
