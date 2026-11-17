import { Settings, X } from 'lucide-react';
import { Lang, setLang, t, useLang } from '../i18n';

interface SettingsPanelProps {
  muted: boolean;
  onToggleMute: () => void;
  depth: boolean;
  onDepthChange: (on: boolean) => void;
  assist: boolean;
  onAssistChange: (on: boolean) => void;
  onClose: () => void;
}

const LANGS: { id: Lang; label: string }[] = [
  { id: 'fi', label: 'Suomi' },
  { id: 'en', label: 'English' },
];

/** Settings: language (Finnish / English) and sound on/off. */
export function SettingsPanel({ muted, onToggleMute, depth, onDepthChange, assist, onAssistChange, onClose }: SettingsPanelProps) {
  const lang = useLang();

  const segment = (active: boolean) =>
    `min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
      active ? 'bg-[#FACC15] text-[#0B1D13]' : 'text-[#D8E6D9] hover:bg-[#193B27]'
    }`;

  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#06110B]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-sm rounded-2xl border border-[#3C7A47]/60 bg-[#10261A] p-5 text-[#F7F9F2] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="settings-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <Settings className="h-6 w-6 text-[#FACC15]" aria-hidden="true" />
            {t('settings')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('closeSettings')}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F7F9F2]/20 bg-[#193B27] hover:bg-[#224E35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span id="lang-label" className="text-xs font-medium text-[#9CB8A3]">
              {t('language')}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0B1D13]/70 p-1" role="radiogroup" aria-labelledby="lang-label">
              {LANGS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  role="radio"
                  aria-checked={lang === l.id}
                  lang={l.id}
                  onClick={() => setLang(l.id)}
                  className={segment(lang === l.id)}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span id="sound-label" className="text-xs font-medium text-[#9CB8A3]">
              {t('sound')}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0B1D13]/70 p-1" role="radiogroup" aria-labelledby="sound-label">
              <button type="button" role="radio" aria-checked={!muted} onClick={() => muted && onToggleMute()} className={segment(!muted)}>
                {t('soundOn')}
              </button>
              <button type="button" role="radio" aria-checked={muted} onClick={() => !muted && onToggleMute()} className={segment(muted)}>
                {t('soundOff')}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span id="gfx-label" className="text-xs font-medium text-[#9CB8A3]">
              {t('graphics')}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0B1D13]/70 p-1" role="radiogroup" aria-labelledby="gfx-label">
              <button type="button" role="radio" aria-checked={!depth} onClick={() => onDepthChange(false)} className={segment(!depth)}>
                {t('graphicsClassic')}
              </button>
              <button type="button" role="radio" aria-checked={depth} onClick={() => onDepthChange(true)} className={segment(depth)}>
                {t('graphicsDepth')}
              </button>
            </div>
            <p className="text-xs text-[#9CB8A3]">{t('graphicsHint')}</p>
          </div>

          <div className="flex flex-col gap-2">
            <span id="assist-label" className="text-xs font-medium text-[#9CB8A3]">
              {t('assist')}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0B1D13]/70 p-1" role="radiogroup" aria-labelledby="assist-label">
              <button type="button" role="radio" aria-checked={!assist} onClick={() => onAssistChange(false)} className={segment(!assist)}>
                {t('assistOff')}
              </button>
              <button type="button" role="radio" aria-checked={assist} onClick={() => onAssistChange(true)} className={segment(assist)}>
                {t('assistOn')}
              </button>
            </div>
            <p className="text-xs text-[#9CB8A3]">{t('assistHint')}</p>
          </div>

          <p className="border-t border-[#F7F9F2]/10 pt-3 text-xs text-[#9CB8A3]">{t('gamepadHint')}</p>
        </div>
      </div>
    </div>
  );
}
