'use client';

import {
  ConfirmDialog,
  ConfirmDialogAction,
  ConfirmDialogCancel,
  ConfirmDialogContent,
  ConfirmDialogDescription,
  ConfirmDialogError,
  ConfirmDialogFooter,
  ConfirmDialogHeader,
  ConfirmDialogTitle,
  ConfirmDialogTrigger,
} from '@/registry/bases/radix/confirm-dialog/confirm-dialog';

export default function ConfirmDialogSpanishExample() {
  return (
    <ConfirmDialog
      pendingLabel="Procesando…"
      errorMessage="No se pudo completar la acción. Inténtalo de nuevo."
    >
      <ConfirmDialogTrigger variant="destructive">Eliminar cuenta</ConfirmDialogTrigger>
      <ConfirmDialogContent>
        <ConfirmDialogHeader>
          <ConfirmDialogTitle>¿Eliminar la cuenta?</ConfirmDialogTitle>
          <ConfirmDialogDescription>
            Se borrarán tus datos de forma permanente. Esta acción no se puede deshacer.
          </ConfirmDialogDescription>
        </ConfirmDialogHeader>
        <ConfirmDialogError />
        <ConfirmDialogFooter>
          <ConfirmDialogCancel>Cancelar</ConfirmDialogCancel>
          <ConfirmDialogAction
            variant="destructive"
            onConfirm={() => Promise.reject(new Error('offline'))}
          >
            Eliminar
          </ConfirmDialogAction>
        </ConfirmDialogFooter>
      </ConfirmDialogContent>
    </ConfirmDialog>
  );
}
