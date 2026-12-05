export function Footer() {
  return (
    <footer className="mt-auto border-t border-border/40 px-6 py-8 text-center text-xs text-muted-foreground">
      <p>
        Verix is a portfolio project, not a medical product. Label data from{" "}
        <a href="https://open.fda.gov" target="_blank" rel="noreferrer" className="underline">
          openFDA
        </a>
        . Not reviewed by the FDA, not for clinical use.
      </p>
    </footer>
  );
}
