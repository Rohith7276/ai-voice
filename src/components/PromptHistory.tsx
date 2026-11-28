import React from 'react';
import { History, X, Clock, ArrowRight, Trash2 } from 'lucide-react';
import type { AiMessage } from '../types';

interface PromptHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  history: AiMessage[];
  onSelectMessage: (msg: AiMessage) => void;
  onClearHistory: () => void;
}

export const PromptHistory: React.FC<PromptHistoryProps> = ({
  isOpen,
  onClose,
  history,
  onSelectMessage,
  onClearHistory,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:max-w-md bg-slate-900/98 border-l border-white/15 shadow-2xl backdrop-blur-xl p-4 sm:p-6 flex flex-col text-slate-100 animate-in slide-in-from-right duration-300">
      <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-white/10 mb-3 sm:mb-4">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400" />
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-white">Session Memory & History</h3>
            <span className="text-[10px] text-amber-400 font-mono">Cleared on tab exit</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {history.length > 0 && (
            <button
              onClick={onClearHistory}
              title="Clear active session history"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4 sm:p-6 text-slate-500">
          <Clock className="w-8 h-8 sm:w-10 sm:h-10 mb-2 opacity-40" />
          <p className="text-xs sm:text-sm font-medium">No previous speech queries in this session</p>
          <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
            Questions asked in this session are remembered by the AI for context and follow-ups. The session clears automatically when you exit or close the tab.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-2.5 sm:space-y-3 pr-1">
          {history.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                onSelectMessage(item);
                onClose();
              }}
              className="p-3 sm:p-4 rounded-xl bg-slate-950/60 border border-white/10 hover:border-indigo-500/40 hover:bg-white/5 cursor-pointer transition group"
            >
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400 mb-1.5">
                <span className="font-mono">
                  {new Date(item.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span className="text-indigo-400 group-hover:translate-x-1 transition flex items-center gap-1 font-semibold">
                  Load <ArrowRight className="w-3 h-3" />
                </span>
              </div>
              <h4 className="text-xs font-semibold text-slate-200 line-clamp-1 mb-1">
                "{item.prompt}"
              </h4>
              <p className="text-xs text-slate-400 line-clamp-2">{item.response}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
