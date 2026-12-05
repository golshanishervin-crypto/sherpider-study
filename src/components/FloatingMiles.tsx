import { Bot } from 'lucide-react';

export default function FloatingMiles({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="مایلز"
      className="fixed bottom-[calc(100px+env(safe-area-inset-bottom))] left-4 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-red-500 to-red-800 text-white flex items-center justify-center shadow-lg shadow-red-500/40 ring-2 ring-red-300/40 hover:scale-110 active:scale-95 transition-transform"
    >
      <Bot size={28} />
    </button>
  );
}