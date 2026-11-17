import { FormEvent, useState } from 'react';
import { t, useLang } from '../i18n';
import { normalizeNickname } from '../lib/leaderboard';

interface NicknameFormProps {
  initial?: string;
  submitLabel: string;
  onSave: (name: string) => void;
  onCancel?: () => void;
}

export function NicknameForm({ initial = '', submitLabel, onSave, onCancel }: NicknameFormProps) {
  useLang();
  const [value, setValue] = useState(initial);
  const [touched, setTouched] = useState(false);
  const valid = normalizeNickname(value);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (valid) onSave(valid);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <label htmlFor="nickname" className="text-xs font-medium text-[#9CB8A3]">
        {t('nicknameLabel')}
      </label>
      <div className="flex gap-2">
        <input
          id="nickname"
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={16}
          autoComplete="nickname"
          enterKeyHint="done"
          placeholder={t('nicknamePlaceholder')}
          aria-invalid={touched && !valid}
          className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#F7F9F2]/20 bg-[#0B1D13] px-3 text-base text-[#F7F9F2] placeholder:text-[#9CB8A3]/60 focus:border-[#FACC15] focus:outline-none"
        />
        <button
          type="submit"
          className="min-h-[44px] shrink-0 rounded-xl bg-[#FACC15] px-4 text-sm font-bold text-[#0B1D13] hover:bg-[#FDE047] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F9F2]"
        >
          {submitLabel}
        </button>
      </div>
      {touched && !valid && (
        <p className="text-xs text-[#FB7185]">{t('nicknameRule')}</p>
      )}
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="self-start text-xs font-medium text-[#9CB8A3] underline-offset-2 hover:underline"
        >
          {t('cancel')}
        </button>
      )}
    </form>
  );
}
