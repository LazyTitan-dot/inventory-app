import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import './Dialog.css';

interface Props {
  title: string;
  kind: 'product' | 'order';
  onClose: () => void;
  children: ReactNode;
}

export default function PulsoDialog({ title, kind, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const order = kind === 'order';
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const previous = document.activeElement;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={ref} className="pl-dialog" data-kind={kind} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="pl-dialog-inner">
        <header>
          {order && <img src="/assets/pulso/bag.webp" alt="" draggable={false} />}
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="pl-round" data-cue="close"
            aria-label={order ? 'Cerrar ventana' : 'Cerrar'} onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
