export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="Lurie Research Network" className="w-7 h-7" />
            <span className="text-sm font-medium text-white">Lurie Research Network</span>
          </div>
          <p className="text-xs text-slate-500">
            &copy; {new Date().getFullYear()} Lurie Research Network. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
