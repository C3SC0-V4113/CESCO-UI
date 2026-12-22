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

function Heading() {
  return (
    <ConfirmDialogHeader>
      <ConfirmDialogTitle>¿Eliminar la cuenta?</ConfirmDialogTitle>
      <ConfirmDialogDescription>
        Se borrarán tus datos de forma permanente. Esta acción no se puede deshacer.
      </ConfirmDialogDescription>
    </ConfirmDialogHeader>
  );
}

function Buttons() {
  return (
    <ConfirmDialogFooter>
      <ConfirmDialogCancel>Cancelar</ConfirmDialogCancel>
      <ConfirmDialogAction
        variant="destructive"
        onConfirm={() => Promise.reject(new Error('offline'))}
      >
        Eliminar
      </ConfirmDialogAction>
    </ConfirmDialogFooter>
  );
}

function SpanishContent() {
  return (
    <ConfirmDialogContent>
      <Heading />
      <ConfirmDialogError />
      <Buttons />
    </ConfirmDialogContent>
  );
}

export default function ConfirmDialogSpanishExample() {
  return (
    <ConfirmDialog
      pendingLabel="Procesando…"
      errorMessage="No se pudo completar la acción. Inténtalo de nuevo."
    >
      <ConfirmDialogTrigger variant="destructive">Eliminar cuenta</ConfirmDialogTrigger>
      <SpanishContent />
    </ConfirmDialog>
  );
}
