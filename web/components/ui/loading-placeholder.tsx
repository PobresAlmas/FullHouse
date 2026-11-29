export function LoadingPlaceholder({
    label,
    className = "",
}: {
    label: string;
    className?: string;
}) {
    return (
        <div role="status" className={`grid content-center px-5 py-6 ${className}`}>
            <span className="sr-only">{label}</span>
            <div aria-hidden="true" className="loading-placeholder mx-auto w-full max-w-lg">
                <div className="grid gap-3 motion-safe:animate-pulse">
                    <div className="h-3 w-1/3 rounded bg-foreground/10" />
                    <div className="h-8 rounded-lg bg-foreground/10" />
                </div>
            </div>
        </div>
    );
}
