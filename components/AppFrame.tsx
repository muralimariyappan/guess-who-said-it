export function AppFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pt-5 pb-16">
      {children}
    </main>
  );
}
