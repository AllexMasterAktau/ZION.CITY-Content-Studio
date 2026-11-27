import { useState, type FormEvent } from 'react';
import { ArrowRight, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import type { ContactChannel, FontScale, UserSession } from '../types';
import { FontScaleSwitcher } from './FontScaleSwitcher';

interface LoginGateProps {
  fontScale: FontScale;
  onChangeFontScale: (scale: FontScale) => void;
  onComplete: (session: UserSession) => void;
}

function validateContact(
  channel: ContactChannel,
  rawValue: string,
): { valid: boolean; normalized: string; error?: string } {
  const trimmed = rawValue.trim();

  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      error:
        channel === 'telegram'
          ? 'Укажите ваш @username или ссылку t.me/...'
          : 'Укажите ваш номер WhatsApp, например +7 999 123-45-67',
    };
  }

  if (channel === 'telegram') {
    const cleaned = trimmed
      .replace(/^https?:\/\/(www\.)?/i, '')
      .replace(/^telegram\.me\//i, 't.me/');

    if (cleaned.startsWith('@')) {
      const handle = cleaned.slice(1);
      if (!/^[a-zA-Z0-9_]{4,32}$/.test(handle)) {
        return {
          valid: false,
          normalized: '',
          error: 'Логин Telegram должен содержать от 4 до 32 латинских букв, цифр или «_».',
        };
      }
      return { valid: true, normalized: `@${handle}` };
    }

    const tmeMatch = cleaned.match(/^t\.me\/([a-zA-Z0-9_]{4,32})\/?$/i);
    if (tmeMatch) {
      return { valid: true, normalized: `t.me/${tmeMatch[1]}` };
    }

    return {
      valid: false,
      normalized: '',
      error: 'Введите Telegram в формате @username или ссылки t.me/username.',
    };
  }

  const digitsOnly = trimmed.replace(/[^\d+]/g, '');
  const normalizedDigits = digitsOnly.startsWith('+')
    ? digitsOnly
    : digitsOnly.startsWith('8') && digitsOnly.length === 11
      ? `+7${digitsOnly.slice(1)}`
      : digitsOnly.startsWith('7') && digitsOnly.length === 11
        ? `+${digitsOnly}`
        : `+${digitsOnly}`;

  const pureDigits = normalizedDigits.slice(1);
  if (!/^\d{10,15}$/.test(pureDigits)) {
    return {
      valid: false,
      normalized: '',
      error:
        'Введите корректный номер WhatsApp с кодом страны (10–15 цифр, например +7 916 123-45-67).',
    };
  }

  return { valid: true, normalized: normalizedDigits };
}

export function LoginGate({ fontScale, onChangeFontScale, onComplete }: LoginGateProps) {
  const [channel, setChannel] = useState<ContactChannel>('telegram');
  const [contactInput, setContactInput] = useState('');
  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateContact(channel, contactInput);
    if (!result.valid) {
      setError(result.error ?? 'Проверьте корректность контакта.');
      return;
    }

    const cleanedContact = result.normalized.toLowerCase();
    const cleanedCode = adminCodeInput.trim().toLowerCase();

    const isCreatorByContact =
      cleanedContact.includes('allmasters13') ||
      cleanedContact.includes('allexmaster') ||
      cleanedContact === '@allmasters13' ||
      cleanedContact === 't.me/allmasters13';

    const isAdminCodeValid =
      cleanedCode === 'zion2026' || cleanedCode === 'admin' || cleanedCode === 'robert';

    const isAdmin = isCreatorByContact || isAdminCodeValid;

    setError(null);
    onComplete({
      channel,
      contact: contactInput.trim(),
      normalizedContact: result.normalized,
      isAdmin,
      savedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen bg-[#F2F6F5] flex flex-col justify-between px-8 py-8">
      <header className="max-w-[1440px] w-full mx-auto flex items-center justify-between gap-6">
        <span className="font-display text-[22px] font-bold tracking-tight text-[#0B1F1C]">
          ZION.CITY Content Studio
        </span>
        <FontScaleSwitcher value={fontScale} onChange={onChangeFontScale} />
      </header>

      <main className="max-w-[680px] w-full mx-auto my-auto py-8">
        <div className="bg-white border-2 border-[#B5D0CB] rounded-2xl p-9 shadow-sm">
          <div className="mb-7">
            <p className="text-[1.0625rem] font-semibold text-[#0A5C55] mb-2">
              Вход в кабинет участника
            </p>
            <h1 className="font-display text-[1.75rem] font-bold text-[#0B1F1C] leading-snug text-balance">
              Представьтесь, чтобы открыть студию контента
            </h1>
            <p className="mt-3 text-[1.1875rem] leading-[1.65] text-[#1E3532]">
              Укажите ваш Telegram или номер WhatsApp. Для доступа создателя/администратора к базе знаний укажите секретный код администратора.
            </p>
          </div>

          <div
            className="grid grid-cols-2 gap-2 p-1.5 bg-[#E6F1EF] border-2 border-[#B5D0CB] rounded-xl mb-6"
            role="tablist"
            aria-label="Выбор мессенджера для входа"
          >
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'telegram'}
              onClick={() => {
                setChannel('telegram');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-lg text-[1.125rem] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                channel === 'telegram'
                  ? 'bg-[#0F766E] text-white shadow-xs'
                  : 'text-[#132A27] hover:bg-white'
              }`}
            >
              <MessageCircle className="w-5 h-5 shrink-0" />
              <span>Telegram</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'whatsapp'}
              onClick={() => {
                setChannel('whatsapp');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-lg text-[1.125rem] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                channel === 'whatsapp'
                  ? 'bg-[#0F766E] text-white shadow-xs'
                  : 'text-[#132A27] hover:bg-white'
              }`}
            >
              <Phone className="w-5 h-5 shrink-0" />
              <span>WhatsApp</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="contact-input"
                className="block text-[1.125rem] font-bold text-[#0B1F1C] mb-2"
              >
                {channel === 'telegram'
                  ? 'Ваш Telegram (@username или ссылка t.me/...)'
                  : 'Ваш номер WhatsApp (с кодом страны)'}
              </label>
              <input
                id="contact-input"
                type={channel === 'whatsapp' ? 'tel' : 'text'}
                value={contactInput}
                onChange={(e) => {
                  setContactInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={
                  channel === 'telegram'
                    ? '@elena_zion или t.me/elena_zion'
                    : '+7 916 123-45-67'
                }
                autoComplete={channel === 'whatsapp' ? 'tel' : 'username'}
                className={`w-full rounded-xl border-2 bg-white px-4 py-3.5 text-[1.25rem] font-medium text-[#0B1F1C] placeholder:text-[#4F6864] focus:outline-none focus:ring-3 transition-colors ${
                  error
                    ? 'border-[#B91C1C] focus:ring-[#B91C1C]/25'
                    : 'border-[#7CA69F] focus:border-[#0F766E] focus:ring-[#0F766E]/25'
                }`}
              />
              {error ? (
                <p className="mt-2.5 text-[1.0625rem] font-semibold text-[#991B1B]" role="alert">
                  {error}
                </p>
              ) : (
                <p className="mt-2.5 text-[1.0625rem] text-[#1E3532]">
                  {channel === 'telegram'
                    ? 'Пример: @ivan_petrov или t.me/ivan_petrov'
                    : 'Пример: +7 999 123-45-67 или +375 29 123-45-67'}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-code-input"
                className="block text-[1.125rem] font-bold text-[#0B1F1C] mb-2 flex items-center gap-2"
              >
                <ShieldCheck className="w-5 h-5 text-[#0A5C55]" />
                <span>Секретный код админа / создателя (опционально)</span>
              </label>
              <input
                id="admin-code-input"
                type="password"
                value={adminCodeInput}
                onChange={(e) => setAdminCodeInput(e.target.value)}
                placeholder="Для доступа к Базе знаний (AllexMaster)"
                className="w-full rounded-xl border-2 border-[#7CA69F] bg-white px-4 py-3 text-[1.1875rem] font-medium text-[#0B1F1C] placeholder:text-[#4F6864] focus:outline-none focus:border-[#0F766E] focus:ring-3 focus:ring-[#0F766E]/25"
              />
              <p className="mt-1.5 text-[1rem] text-[#1E3532]">
                Если вы создатель (allmasters13@gmail.com), введите секретный код или укажите ваш логин для открытия вкладки «База знаний».
              </p>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5B54] text-white font-bold text-[1.1875rem] py-4 px-6 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
            >
              <span>Войти в Content Studio</span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>
          </form>

          <div className="mt-7 pt-5 border-t-2 border-[#DCEAE7] flex flex-wrap items-center gap-x-3 gap-y-1 text-[1.0625rem] font-medium text-[#1E3532]">
            <span>Для широкой взрослой аудитории</span>
            <span aria-hidden="true">·</span>
            <span>Крупный читаемый шрифт</span>
            <span aria-hidden="true">·</span>
            <span>Экосистема ZION.CITY</span>
          </div>
        </div>
      </main>

      <footer className="max-w-[1440px] w-full mx-auto text-center text-[1.0625rem] text-[#1E3532]">
        Контакт хранится только на вашем компьютере и меняется одной кнопкой.
      </footer>
    </div>
  );
}
