import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import Input from './Input';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  description = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  confirmKeyword = '',
}) {
  const [typedText, setTypedText] = useState('');

  useEffect(() => {
    if (!isOpen) setTypedText('');
  }, [isOpen]);

  const keywordMatched =
    !confirmKeyword || typedText.trim().toUpperCase() === confirmKeyword.toUpperCase();

  return (
    <Modal isOpen={isOpen} onClose={loading ? undefined : onClose} size="sm" showClose={!loading}>
      <div className="flex flex-col items-center text-center">
        <div
          className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
            variant === 'danger'
              ? 'bg-rose-100 text-rose-600'
              : variant === 'success'
              ? 'bg-emerald-100 text-emerald-600'
              : 'bg-amber-100 text-amber-600'
          }`}
        >
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>

        <h3 className="text-lg font-bold text-slate-800">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>

        {confirmKeyword && (
          <div className="mt-4 w-full text-left">
            <Input
              label={`Type "${confirmKeyword}" to confirm`}
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder={confirmKeyword}
              autoComplete="off"
            />
          </div>
        )}

        <div className="mt-6 flex w-full flex-col-reverse gap-3 sm:flex-row">
          <Button
            variant="secondary"
            fullWidth
            onClick={onClose}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'success' ? 'success' : variant === 'primary' ? 'primary' : 'danger'}
            fullWidth
            loading={loading}
            disabled={!keywordMatched}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
