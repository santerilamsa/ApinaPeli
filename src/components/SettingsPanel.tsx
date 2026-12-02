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
      active ? 'bg-[#FFD23F] text-[#24170F]' : 'text-[#E9D9B8] hover:bg-[#4A2F1F]'
    }`;

  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#140C07]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-sm rounded-2xl border border-[#8A5A33]/60 bg-[#2E1D14] p-5 text-[#FFF6D8] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="settings-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <Settings className="h-6 w-6 text-[#FFD23F]" aria-hidden="true" />
            {t('settings')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('closeSettings')}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FFF6D8]/20 bg-[#4A2F1F] hover:bg-[#5E3D28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span id="lang-label" className="text-xs font-medium text-[#C4AD8B]">
              {t('language')}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#24170F]/70 p-1" role="radiogroup" aria-labelledby="lang-label">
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
            <span id="sound-label" className="text-xs font-medium text-[#C4AD8B]">
              {t('sound')}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#24170F]/70 p-1" role="radiogroup" aria-labelledby="sound-label">
              <button type="button" role="radio" aria-checked={!muted} onClick={() => muted && onToggleMute()} className={segment(!muted)}>
                {t('soundOn')}
              </button>
              <button type="button" role="radio" aria-checked={muted} onClick={() => !muted && onToggleMute()} className={segment(muted)}>
                {t('soundOff')}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span id="gfx-label" className="text-xs font-medium text-[#C4AD8B]">
              {t('graphics')}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#24170F]/70 p-1" role="radiogroup" aria-labelledby="gfx-label">
              <button type="button" role="radio" aria-checked={!depth} onClick={() => onDepthChange(false)} className={segment(!depth)}>
                {t('graphicsClassic')}
              </button>
              <button type="button" role="radio" aria-checked={depth} onClick={() => onDepthChange(true)} className={segment(depth)}>
                {t('graphicsDepth')}
              </button>
            </div>
            <p className="text-xs text-[#C4AD8B]">{t('graphicsHint')}</p>
          </div>

          <div className="flex flex-col gap-2">
            <span id="assist-label" className="text-xs font-medium text-[#C4AD8B]">
              {t('assist')}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#24170F]/70 p-1" role="radiogroup" aria-labelledby="assist-label">
              <button type="button" role="radio" aria-checked={!assist} onClick={() => onAssistChange(false)} className={segment(!assist)}>
                {t('assistOff')}
              </button>
              <button type="button" role="radio" aria-checked={assist} onClick={() => onAssistChange(true)} className={segment(assist)}>
                {t('assistOn')}
              </button>
            </div>
            <p className="text-xs text-[#C4AD8B]">{t('assistHint')}</p>
          </div>

          <p className="border-t border-[#FFF6D8]/10 pt-3 text-xs text-[#C4AD8B]">{t('gamepadHint')}</p>
        </div>
      </div>
    </div>
  );
}
