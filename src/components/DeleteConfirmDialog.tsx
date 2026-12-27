import { useState } from 'react';
import { AlertCircle, TriangleAlert } from 'lucide-react';
import { Button } from './ui';
import { ApiError } from '../lib/api';

/** Maps a failed deletion to a plain, honest message. Nothing is deleted on error. */
export function deleteErrorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 404) {
      return 'The server has no permanent-delete action for this record type yet, so nothing was deleted. The record is unchanged.';
    }
    return e.message;
  }
  return e instanceof Error ? e.message : 'Deletion failed. Nothing was deleted.';
}

interface DeleteConfirmDialogProps {
  /** What is being removed, e.g. `student "Maya Sharma" (Roll 201)`. */
  recordName: string;
  /** What permanent deletion means for this record. */
  description: string;
  /** Related records and dependencies the user should know about first. */
  warnings?: string[];
  onConfirm: () => Promise<void>;
  /** Called with true when the record was deleted, false on cancel. */
  onClose: (deleted: boolean) => void;
}

export function DeleteConfirmDialog({ recordName, description, warnings = [], onConfirm, onClose }: DeleteConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose(true);
    } catch (e) {
      setError(deleteErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-900/50" onClick={() => { if (!busy) onClose(false); }} />
      <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
            <TriangleAlert className="h-5 w-5 text-red-600" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">Delete {recordName}?</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
          </div>
        </div>

        {warnings.length > 0 && (
          <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 ring-1 ring-amber-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Related records</p>
            <ul className="mt-1.5 space-y-1">
              {warnings.map((w) => (
                <li key={w} className="flex items-start gap-1.5 text-xs leading-relaxed text-amber-800">
                  <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" /> {w}
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="mt-3 text-xs font-semibold text-red-700">This action is permanent and cannot be undone.</p>
        {error && (
          <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => onClose(false)} disabled={busy}>Cancel</Button>
          <Button variant="danger" onClick={() => void confirm()} disabled={busy}>
            {busy ? 'Deleting…' : 'Delete Permanently'}
          </Button>
        </div>
      </div>
    </div>
  );
}
