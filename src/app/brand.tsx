export function Brand({ disabled = false }: { disabled?: boolean }) {
  return (
    <a
      className="brand"
      href={disabled ? undefined : "/#start"}
      aria-label="KattKoll, startsida"
    >
      <svg
        aria-hidden
        viewBox="0 0 56 50"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M9 21 9 5Q9 2 12 4L23 12Q28 11 33 12L45 4Q48 2 47 6L46.5 21C54 39 40 46 28 46S2 39 9 21Z"
          fill="currentColor"
        />
        <path
          stroke="#faf8f5"
          d="M17 25q3-5 6 0m12-2v3M24 33q1 3 4 0 3 3 4 0m-5-3h2l-1 1z"
        />
        <path d="M12 30 2 28m10 6-9 2m41-6 10-2m-10 6 9 2" />
      </svg>
      KattKoll
    </a>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <Brand />
        <a href="/#kattkunskap">Kattkunskap</a>
        <a href="/kontakt">Kontakt & annonsering</a>
        <a href="/integritet">Integritetspolicy</a>
        <a href="/villkor">Användarvillkor</a>
      </div>
    </footer>
  );
}
