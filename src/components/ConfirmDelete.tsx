import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./ui";

interface Props {
  title: string;
  children: ReactNode;
  /** Optional extra choice, e.g. "Also delete 3 session records". */
  option?: string;
  onConfirm: (optionChecked: boolean) => void;
  onCancel: () => void;
}

/** A small modal that asks before anything is deleted. Escape or the backdrop cancels. */
export function ConfirmDelete({ title, children, option, onConfirm, onCancel }: Props) {
  const [checked, setChecked] = useState(true);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-delete-title" className="text-base font-semibold">{title}</h2>
        <div className="mt-2 text-[13px] text-muted">{children}</div>
        {option && (
          <label className="mt-4 flex cursor-pointer items-start gap-3 text-[13px]">
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 size-4 accent-[#ff7a1f]" />
            <span>{option}</span>
          </label>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button ref={cancelRef} size="sm" onClick={onCancel}>Cancel</Button>
          <Button size="sm" variant="danger" onClick={() => onConfirm(!!option && checked)}>Delete</Button>
        </div>
      </div>
    </div>
  );
}
