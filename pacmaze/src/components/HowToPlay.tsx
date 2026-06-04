import React from 'react';
import { ArrowLeft, Gamepad2, Compass, Shield, Zap } from 'lucide-react';
import { motion } from 'motion/react';

interface HowToPlayProps {
  onBack: () => void;
}

export default function HowToPlay({ onBack }: HowToPlayProps) {
  return (
    <div id="how-to-play-container" className="flex flex-col items-center justify-center p-6 bg-[#030903] border-2 border-green-800/40 rounded-none w-full max-w-lg shadow-2xl overflow-y-auto max-h-[85vh] scrollbar-thin scrollbar-thumb-green-900">
      <div className="flex items-center gap-3 mb-5">
        <Compass className="w-8 h-8 text-green-400 animate-spin" />
        <h2 className="text-2xl font-bold font-serif tracking-wider text-green-300">
          CARA BERMAIN
        </h2>
      </div>

      <div className="w-full flex flex-col gap-5 text-sm">
        {/* Controls block */}
        <div className="p-3 bg-green-950/25 border border-green-900/30 rounded-xl">
          <h3 className="flex items-center gap-2 font-bold text-green-400 mb-2">
            <Gamepad2 className="w-4 h-4" /> KONTROL LOGIKA
          </h3>
          <ul className="list-disc pl-5 space-y-1 text-green-200/90 font-mono text-xs">
            <li><span className="text-yellow-400">WASD / ARROW KEYS</span> : Bergerak ke 4 Arah</li>
            <li><span className="text-yellow-400">P / PAUSE ESC</span> : Menghentikan Sementara (Pause)</li>
            <li><span className="text-yellow-400">M</span> : Mematikan / Menyalakan Suara (Mute Volume)</li>
            <li><span className="text-yellow-400">R</span> : Memulai Ulang (saat Game Over atau Paused)</li>
            <li><span className="text-yellow-400">SPACE</span> : Lewati Intro / Mulai dari Layar Menu</li>
          </ul>
        </div>

        {/* Mechanism block */}
        <div className="p-3 bg-green-950/25 border border-green-900/30 rounded-xl">
          <h3 className="flex items-center gap-2 font-bold text-green-400 mb-2">
            <Shield className="w-4 h-4" /> TOTEM KUNO & SPIRIT MODE
          </h3>
          <p className="text-xs text-green-200/80 mb-2">
            Ambil <span className="text-yellow-400 font-bold">Power Pellet (Ancient Totem 🗿)</span> untuk mengaktifkan kekuatan leluhur rimba!
          </p>
          <ul className="list-disc pl-5 space-y-1 text-green-200/90 text-xs">
            <li>Saat predator hutan berwarna <span className="text-blue-400 font-bold">Biru Tua</span>, Anda masuk ke <span className="text-cyan-400 font-bold">Spirit Mode</span> dan dapat menjinakkan mereka untuk skor ganda (<span className="text-yellow-400">200 → 400 → 800 → 1600!</span>).</li>
            <li>Anda mendapatkan dorongan <span className="text-green-400 font-bold">🛡 SHIELD & SPEED GAIN TRACING</span> pada penjelajah rimba Anda!</li>
            <li>Segera lari dan hindari mereka jika warna predator kembali normal!</li>
          </ul>
        </div>

        {/* 4 Ghosts Personalities block */}
        <div className="p-3 bg-green-950/25 border border-green-900/30 rounded-xl">
          <h3 className="flex items-center gap-2 font-bold text-orange-400 mb-2">
            👹 4 KEPRIBADIAN PRE-PREDATOR
          </h3>
          <p className="text-xs text-green-200/80 mb-3">
            Setiap hantu predator memiliki sistem radar kecerdasan yang unik:
          </p>
          <div className="space-y-2 text-xs">
            <div className="bg-[#051505] p-2 rounded-lg border border-orange-950/60">
              <span className="text-orange-400 font-bold font-serif">1. HARIMAU 🐅 (VIPER - Crimson) [AKSES CEPAT]</span>
              <p className="text-[11px] text-green-200/80 leading-relaxed mt-0.5">
                Sangat agresif. Selalu mengunci & mengejar posisi Anda secara langsung melewati rute tercepat.
              </p>
            </div>
            <div className="bg-[#051505] p-2 rounded-lg border border-teal-950/60">
              <span className="text-teal-400 font-bold font-serif">2. ULAR 🐍 (MAMBA - Cyan) [PREDIKSI ARAH]</span>
              <p className="text-[11px] text-green-200/80 leading-relaxed mt-0.5">
                Mencoba menebak pergerakan Anda dengan menargetkan posisi <span className="text-yellow-400">4 petak di depan</span> arah berjalan Anda untuk memotong jalan.
              </p>
            </div>
            <div className="bg-[#051505] p-2 rounded-lg border border-zinc-800">
              <span className="text-zinc-400 font-bold font-serif">3. GORILA 🦍 (JAGUAR - Grey) [VEKTOR UNIK]</span>
              <p className="text-[11px] text-green-200/80 leading-relaxed mt-0.5">
                Mengombinasikan posisi Anda, arah gerak, serta posisi Harimau untuk koordinat target yang tak stabil & sulit ditebak.
              </p>
            </div>
            <div className="bg-[#051505] p-2 rounded-lg border border-green-950">
              <span className="text-green-400 font-bold font-serif">4. BUAYA 🐊 (MANTIS - Crocodile Green) [CHAOTIC]</span>
              <p className="text-[11px] text-green-200/80 leading-relaxed mt-0.5">
                Pendekatan unik: Jika jarak dari Anda <span className="text-yellow-400">di atas 8 petak</span>, ia akan mengejar aktif. Jika terlalu dekat, ia malah kabur memutar.
              </p>
            </div>
          </div>
        </div>

        {/* Fruits / Bonus items */}
        <div className="p-3 bg-green-950/25 border border-green-900/30 rounded-xl">
          <h3 className="flex items-center gap-2 font-bold text-green-300 mb-2">
            🍒 BUAH BONUS PROGRESSIF (FRUIT BONUS)
          </h3>
          <p className="text-xs text-green-200/80 mb-3">
            Buah segar muncul di pusat labirin saat Anda memakan 30% atau 70% dari seluruh titik hutan:
          </p>
          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
            <div className="flex items-center gap-2 bg-[#051505] p-2 rounded-lg border border-green-950">
              <span className="text-lg">🍒</span>
              <div>
                <span className="text-green-300">Level 1: Cherry</span>
                <span className="block text-[10px] text-yellow-500">+100 Poin</span>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-[#051505] p-2 rounded-lg border border-green-950">
              <span className="text-lg">🍓</span>
              <div>
                <span className="text-green-300">Level 2: Strawb</span>
                <span className="block text-[10px] text-yellow-500">+300 Poin</span>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-[#051505] p-2 rounded-lg border border-green-950">
              <span className="text-lg">🍊</span>
              <div>
                <span className="text-green-300">Level 3: Orange</span>
                <span className="block text-[10px] text-yellow-500">+500 Poin</span>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-[#051505] p-2 rounded-lg border border-green-950">
              <span className="text-lg">🍎</span>
              <div>
                <span className="text-green-300">Level 4: Apple</span>
                <span className="block text-[10px] text-yellow-500">+700 Poin</span>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-[#051505] p-2 rounded-lg border border-green-950">
              <span className="text-lg">🍈</span>
              <div>
                <span className="text-green-300">Level 5: Melon</span>
                <span className="block text-[10px] text-yellow-500">+1000 Poin</span>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-[#051505] p-2 rounded-lg border border-green-950">
              <span className="text-lg">🍉</span>
              <div>
                <span className="text-green-300">Level 6+: WMelon</span>
                <span className="block text-[10px] text-yellow-500">+2000 Poin</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={onBack}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-green-900 border border-green-700 text-green-100 rounded-xl hover:bg-green-800 font-bold active:scale-95 transition-all text-sm mt-5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Menu
      </button>
    </div>
  );
}
