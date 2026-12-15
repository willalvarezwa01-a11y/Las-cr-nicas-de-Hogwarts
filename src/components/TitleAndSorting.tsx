import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Play, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import { SORTING_QUESTIONS } from '../game/data';
import { drawCharacterSprite, HOUSE_COLORS } from '../game/pixelArt';
import { sfx } from '../game/sound';
import { HouseId, PlayerState } from '../game/types';
import { HogwartsLogo, HouseCrest } from './GameIcons';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleAndSortingProps {
  existingSave: PlayerState | null;
  onContinue: () => void;
  onStartNewGame: (name: string, house: HouseId) => void;
}

const HOUSE_LIST: HouseId[] = ['gryffindor', 'slytherin', 'ravenclaw', 'hufflepuff'];

export const TitleAndSorting: React.FC<TitleAndSortingProps> = ({
  existingSave,
  onContinue,
  onStartNewGame,
}) => {
  const [stage, setStage] = useState<'title' | 'name' | 'quiz' | 'result'>('title');
  const [playerName, setPlayerName] = useState('Alex');
  const [qIndex, setQIndex] = useState(0);
  const [scores, setScores] = useState<Record<HouseId, number>>({
    gryffindor: 0,
    slytherin: 0,
    ravenclaw: 0,
    hufflepuff: 0,
  });
  const [chosenHouse, setChosenHouse] = useState<HouseId>('gryffindor');
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Animate pixel character preview on sorting result & title
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    let frame = 0;
    const id = window.setInterval(() => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawCharacterSprite(ctx, 'player', 16, 22, 4, 'down', frame % 4, chosenHouse);
      frame++;
    }, 240);
    return () => window.clearInterval(id);
  }, [chosenHouse, stage]);

  const handleAnswer = (house: HouseId) => {
    sfx.playSelect();
    const updated = { ...scores, [house]: scores[house] + 1 };
    setScores(updated);

    if (qIndex + 1 < SORTING_QUESTIONS.length) {
      setQIndex(qIndex + 1);
    } else {
      const best = (Object.keys(updated) as HouseId[]).reduce((a, b) =>
        updated[a] >= updated[b] ? a : b
      );
      setChosenHouse(best);
      sfx.playVictory();
      setStage('result');
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-y-auto bg-[#0b0f19] px-4 py-6 text-slate-100">
      {/* Subtle pixel starfield backdrop */}
      <div
        className="pointer-events-none fixed inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 25%, rgba(250,204,21,0.14), transparent 40%), radial-gradient(circle at 80% 70%, rgba(59,130,246,0.14), transparent 45%)',
        }}
      />

      <div className="relative z-10 w-full max-w-xl rounded-2xl border border-amber-500/30 bg-slate-900/95 p-6 sm:p-8 shadow-2xl">
        {stage === 'title' && (
          <div className="flex flex-col items-center text-center">
            <HogwartsLogo className="w-16 h-16 mb-2" />
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-amber-300/80">
              <span>Edición Mundo Abierto</span>
              <span aria-hidden="true">·</span>
              <span>PC &amp; Android APK</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-amber-300 text-balance">
              Crónicas de Hogwarts
            </h1>
            <p className="mt-2 max-w-md text-sm text-slate-300">
              Explora el castillo, Hogsmeade y el Bosque Prohibido en pixel art clásico. Lanza hechizos al instante, habla con NPCs y lleva a tu Casa a la gloria.
            </p>

            {/* 4 House Crests Showcase */}
            <div className="mt-3 flex items-center justify-center gap-3">
              {HOUSE_LIST.map((h) => (
                <div key={h} className="flex flex-col items-center gap-1">
                  <HouseCrest house={h} className="w-8 h-8" />
                </div>
              ))}
            </div>

            {/* Pixel Sprite Crest Preview */}
            <div className="my-5 flex items-center justify-center gap-6 rounded-xl border border-slate-800 bg-slate-950/80 px-6 py-4">
              <canvas
                ref={previewCanvasRef}
                width={96}
                height={108}
                className="pixelated h-24 w-20"
              />
              <div className="text-left text-xs text-slate-300 space-y-1.5">
                <p className="font-semibold text-amber-200">Controles PC y Móvil</p>
                <p>PC: Flechas / WASD · Espacio / Enter · M (Menú)</p>
                <p>Android: Cruceta táctil y botones A / B integrados</p>
                <p>9 mapas · 4 Casas · +15 NPCs · Duelos por turnos</p>
              </div>
            </div>

            <div className="flex w-full flex-col gap-3">
              {existingSave && (
                <button
                  type="button"
                  onClick={() => {
                    sfx.playSelect();
                    onContinue();
                  }}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-5 py-3.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    Continuar Partida ({existingSave.name} · Nv.{existingSave.level} ·{' '}
                    {HOUSE_COLORS[existingSave.house].name})
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  sfx.playSelect();
                  setStage('name');
                }}
                className={`flex w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 text-sm font-bold transition-colors cursor-pointer ${
                  existingSave
                    ? 'border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                    : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                }`}
              >
                {existingSave ? (
                  <RotateCcw className="w-4 h-4" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                <span>{existingSave ? 'Nueva Aventura' : 'Comenzar Aventura'}</span>
              </button>

              <div className="flex justify-center pt-1">
                <PWAInstallButton />
              </div>
            </div>
          </div>
        )}

        {stage === 'name' && (
          <div className="flex flex-col">
            <h2 className="font-display text-2xl font-bold text-amber-300">
              Carta de Admisión
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Escribe el nombre de tu joven mago o bruja antes de pasar al Sombrero Seleccionador.
            </p>

            <label className="mt-5 text-xs font-semibold text-slate-400" htmlFor="wizard-name">
              Nombre del estudiante
            </label>
            <input
              id="wizard-name"
              type="text"
              maxLength={14}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Ej. Alex, Sofía..."
              className="mt-1.5 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base font-semibold text-white focus:border-amber-400 focus:outline-none"
            />

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  sfx.playSelect();
                  setQIndex(0);
                  setScores({ gryffindor: 0, slytherin: 0, ravenclaw: 0, hufflepuff: 0 });
                  setStage('quiz');
                }}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Pasar al Sombrero Seleccionador</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sfx.playSelect();
                  setStage('result');
                }}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Elegir Casa Directo
              </button>
            </div>

            <button
              type="button"
              onClick={() => setStage('title')}
              className="mt-4 self-start text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Volver al inicio
            </button>
          </div>
        )}

        {stage === 'quiz' && (
          <div className="flex flex-col">
            <div className="flex items-center justify-between text-xs text-amber-300/80">
              <span>Ceremonia de Selección</span>
              <span className="font-pixel">
                {qIndex + 1} / {SORTING_QUESTIONS.length}
              </span>
            </div>

            <h2 className="mt-3 font-display text-xl font-bold text-slate-100 leading-snug">
              {SORTING_QUESTIONS[qIndex].question}
            </h2>

            <div className="mt-5 flex flex-col gap-2.5">
              {SORTING_QUESTIONS[qIndex].options.map((opt) => (
                <button
                  key={opt.house}
                  type="button"
                  onClick={() => handleAnswer(opt.house)}
                  className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3.5 text-left text-sm text-slate-100 hover:border-amber-400/60 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {stage === 'result' && (
          <div className="flex flex-col items-center text-center">
            <HouseCrest house={chosenHouse} className="w-14 h-14 mb-1" />
            <p className="text-xs font-semibold text-amber-300">
              El Sombrero Seleccionador ha hablado
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">
              ¡{HOUSE_COLORS[chosenHouse].name}!
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {HOUSE_COLORS[chosenHouse].motto}
            </p>

            <div className="my-4 flex items-center gap-5 rounded-xl border border-slate-800 bg-slate-950 px-6 py-3">
              <canvas
                ref={previewCanvasRef}
                width={96}
                height={108}
                className="pixelated h-24 w-20"
              />
              <div className="text-left">
                <p className="text-sm font-bold text-white">
                  {playerName.trim() || 'Alex'}
                </p>
                <p className="text-xs text-slate-400">
                  Uniforme y bufanda de {HOUSE_COLORS[chosenHouse].name}
                </p>
                <p className="mt-2 text-xs text-amber-300">
                  Inicio: Flipendo · Episkey · Protego
                </p>
              </div>
            </div>

            <p className="mb-2 text-xs text-slate-400">
              ¿Prefieres otra Casa? Como Harry, puedes pedirle cambio al Sombrero:
            </p>
            <div className="grid w-full grid-cols-2 sm:grid-cols-4 gap-2">
              {HOUSE_LIST.map((h) => {
                const active = h === chosenHouse;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => {
                      sfx.playSelect();
                      setChosenHouse(h);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-slate-800 text-amber-300'
                        : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <HouseCrest house={h} className="w-5 h-5 shrink-0" />
                    <span>{HOUSE_COLORS[h].name}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                sfx.playPortal();
                onStartNewGame(playerName.trim() || 'Alex', chosenHouse);
              }}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Entrar al Gran Comedor</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
