import { useState } from 'react';
import { Mic, MicOff, Send, X } from 'lucide-react';
import type { VoiceExecutionResult } from '../store/useHydrationStore';

interface VoiceModalProps {
  open: boolean;
  onClose: () => void;
  onExecutePhrase: (phrase: string) => VoiceExecutionResult;
}

const SAMPLE_PHRASES = [
  'Log 1 glass of water for Maya in Thirstie',
  'Add 500ml of water for me',
  'Add 12 oz of tea for Arthur',
  'How much water has Noah had today?',
  'Undo my last water log',
];

export function VoiceModal({ open, onClose, onExecutePhrase }: VoiceModalProps) {
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [history, setHistory] = useState<VoiceExecutionResult[]>([]);

  if (!open) return null;

  const runPhrase = (phrase: string) => {
    const trimmed = phrase.trim();
    if (!trimmed) return;
    const result = onExecutePhrase(trimmed);
    setHistory((prev) => [result, ...prev].slice(0, 6));
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runPhrase(input);
  };

  const handleStartListening = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (typeof SpeechRec !== 'function') {
      setSpeechNotice('Browser speech capture is unavailable here — type or tap any sample phrase below.');
      return;
    }

    try {
      setSpeechNotice(null);
      const recognition = new (SpeechRec as new () => {
        lang: string;
        interimResults: boolean;
        onstart: () => void;
        onend: () => void;
        onerror: () => void;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        start: () => void;
      })();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = () => {
        setListening(false);
        setSpeechNotice('Microphone permission was not granted. You can test phrases directly below.');
      };
      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript ?? '';
        if (transcript) {
          runPhrase(transcript);
        }
      };
      recognition.start();
    } catch {
      setListening(false);
      setSpeechNotice('Could not start microphone capture. Type or pick a sample phrase below.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#101B28] border border-slate-200 dark:border-slate-800 shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2
              id="voice-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              Hands-Free Voice Router
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Shared headless handler for iOS App Intents (Siri) and Android App Actions
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice command router"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Input + Mic Bar */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleStartListening}
              aria-label={listening ? 'Listening to voice input' : 'Use microphone'}
              className={`min-h-[46px] min-w-[46px] inline-flex items-center justify-center rounded-2xl transition-colors cursor-pointer shrink-0 ${
                listening
                  ? 'bg-rose-600 text-white'
                  : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60'
              }`}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Try "Log 1 glass of water for Noah in Thirstie"'
              aria-label="Voice phrase or thirstie deep link"
              className="flex-1 min-h-[46px] rounded-2xl bg-slate-50 dark:bg-[#0A131E] border border-slate-300 dark:border-slate-700 px-4 text-sm text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
            <button
              type="submit"
              aria-label="Run voice phrase"
              className="min-h-[46px] px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white inline-flex items-center justify-center gap-1.5 text-sm font-medium cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Run</span>
            </button>
          </form>

          {speechNotice && (
            <p className="text-xs text-slate-500 dark:text-slate-400">{speechNotice}</p>
          )}

          {/* One-Tap Natural Sample Phrases */}
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Supported natural phrases (tap to run live)
            </div>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => runPhrase(phrase)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-sky-50 dark:hover:bg-sky-950/50 border border-slate-200/80 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 text-left cursor-pointer transition-colors"
                >
                  &ldquo;{phrase}&rdquo;
                </button>
              ))}
            </div>
          </div>

          {/* Execution Transcript & Resolved Deep Link */}
          {history.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Recent headless executions
              </div>
              {history.map((item, idx) => (
                <div
                  key={`${item.parsed.rawInput}-${idx}`}
                  data-testid="voice-execution-result"
                  className="rounded-2xl bg-slate-50 dark:bg-[#0A131E] border border-slate-200/80 dark:border-slate-800 p-4 space-y-2"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Heard: &ldquo;{item.parsed.rawInput}&rdquo;
                  </div>
                  {item.parsed.deepLinkUri && (
                    <div className="font-mono text-xs text-sky-700 dark:text-sky-300 break-all">
                      {item.parsed.deepLinkUri}
                    </div>
                  )}
                  <div
                    className={`text-sm font-medium ${
                      item.success
                        ? 'text-slate-900 dark:text-white'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {item.spokenResponse}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
