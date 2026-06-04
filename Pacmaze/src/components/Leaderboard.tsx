import React, { useEffect, useState } from 'react';
import { LeaderboardEntry } from '../types';
import { Trophy, ArrowLeft, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LeaderboardProps {
  onBack: () => void;
}

export default function Leaderboard({ onBack }: LeaderboardProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = () => {
    try {
      const saved = localStorage.getItem('junglePacman_leaderboard');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setEntries(parsed.slice(0, 10));
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const clearLeaderboard = () => {
    try {
      localStorage.removeItem('junglePacman_leaderboard');
      setEntries([]);
      setShowConfirm(false);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div id="leaderboard-container" className="flex flex-col items-center justify-center p-6 bg-[#030903] border-2 border-green-800/40 rounded-none w-full max-w-md shadow-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Trophy className="w-8 h-8 text-yellow-500 animate-bounce" />
        <h2 className="text-2xl font-bold font-serif tracking-wider text-green-300">
          RANKING TERBAIK
        </h2>
      </div>

      <div className="w-full h-80 overflow-y-auto mb-6 scrollbar-thin scrollbar-thumb-green-900 scrollbar-track-transparent">
        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-green-700/60 text-sm italic">
            <span>Belum ada skor tercatat.</span>
            <span>Jadilah penjelajah pertama!</span>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <AnimatePresence>
              {entries.map((entry, idx) => {
                const colors = ['text-yellow-400', 'text-slate-300', 'text-amber-600'];
                const rankColor = idx < 3 ? colors[idx] : 'text-green-500';

                return (
                  <motion.div
                    key={`${entry.score}-${idx}`}
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className={`flex items-center justify-between p-3 rounded-xl border border-green-950/40 text-sm ${
                      idx % 2 === 0 ? 'bg-[#0a2a0a]' : 'bg-[#051505]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`font-mono font-bold w-6 text-center ${rankColor}`}>
                        #{idx + 1}
                      </span>
                      <span className="font-mono font-bold tracking-wider text-green-200">
                        {entry.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-mono text-xs text-green-600">
                        LVL {entry.level}
                      </span>
                      <span className="font-mono font-black text-yellow-400">
                        {entry.score.toLocaleString()}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="flex justify-between w-full gap-4 mt-2">
        {!showConfirm ? (
          <>
            <button
              onClick={onBack}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-900/65 border border-green-700/40 text-green-300 rounded-xl hover:bg-green-800 hover:text-green-100 font-bold active:scale-95 transition-all text-sm cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali
            </button>

            {entries.length > 0 && (
              <button
                onClick={() => setShowConfirm(true)}
                className="flex items-center justify-center px-4 py-2 bg-red-950/50 border border-red-900/40 hover:bg-red-950/80 hover:text-red-300 hover:border-red-600/50 text-red-400 rounded-xl transition-all cursor-pointer"
                title="Hapus Leaderboard"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </>
        ) : (
          <>
            <button
              onClick={() => setShowConfirm(false)}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-950 border border-green-900 text-green-400 rounded-xl hover:bg-green-900/40 transition-all text-sm cursor-pointer"
            >
              Batal
            </button>

            <button
              onClick={clearLeaderboard}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-800 border border-red-600 text-white font-bold rounded-xl hover:bg-red-700 hover:scale-105 active:scale-95 transition-all text-sm cursor-pointer animate-pulse"
            >
              <Trash2 className="w-4 h-4" /> Yakin Hapus
            </button>
          </>
        )}
      </div>
    </div>
  );
}
