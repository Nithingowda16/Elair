import { Heart, LogOut, X } from 'lucide-react';

interface SignOutConfirmModalProps {
  isOpen: boolean;
  onStay: () => void;
  onConfirmSignOut: () => void;
}

/** Confirmation modal shown before ending the user's session. */
export function SignOutConfirmModal({
  isOpen,
  onStay,
  onConfirmSignOut,
}: SignOutConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="signout-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl text-center">
        <button
          type="button"
          onClick={onStay}
          aria-label="Close sign out confirmation"
          className="absolute right-4 top-4 rounded-full border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <Heart className="h-6 w-6 fill-rose-500 text-rose-500" aria-hidden="true" />
        </div>

        <h2
          id="signout-confirm-title"
          className="mt-4 text-lg font-bold tracking-tight text-gray-900 leading-snug"
        >
          Please don&apos;t leave me alone,
          <br />
          come back soon Baby
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Your live air quality alerts and daily routine plan will be waiting whenever you return.
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onConfirmSignOut}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-5 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out Anyway</span>
          </button>
          <button
            type="button"
            onClick={onStay}
            className="inline-flex items-center justify-center rounded-full bg-emerald-800 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            Stay With Elair
          </button>
        </div>
      </div>
    </div>
  );
}
