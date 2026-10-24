/** Large centered heading with the strike-through rule used across the portfolio. */
export const SectionTitle = ({ children, subtitle }: { children: React.ReactNode; subtitle?: string }) => (
  <div className="mb-10 space-y-4">
    <div className="relative">
      <h2 className="relative z-10 mx-auto w-fit bg-background px-4 text-center text-[1.75rem] font-extrabold tracking-[8px] sm:text-[2.5rem] md:text-[3rem] lg:text-[3.5rem]">
        {children}
      </h2>
      <span aria-hidden className="absolute left-0 top-1/2 h-1 w-full -translate-y-1/2 bg-slate-200/80" />
    </div>
    {subtitle && <p className="text-center text-lg text-muted-foreground">{subtitle}</p>}
  </div>
);
