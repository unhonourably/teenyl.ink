export default function Footer() {
  return (
    <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t border-border">
      <p className="text-xs text-muted-foreground">
        © TeenyLink
      </p>
      <nav className="sm:ml-auto flex gap-4 sm:gap-6">
        <a className="text-xs text-muted-foreground hover:text-foreground hover:underline underline-offset-4" href="#">
          Terms of Service
        </a>
        <a className="text-xs text-muted-foreground hover:text-foreground hover:underline underline-offset-4" href="#">
          Privacy
        </a>
      </nav>
    </footer>
  )
}
