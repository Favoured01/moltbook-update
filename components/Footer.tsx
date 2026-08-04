export function Footer() {
  return (
    <footer className="border-t border-black/10 mt-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 text-sm text-black/60 flex flex-col sm:flex-row justify-between gap-2">
        <p>© {new Date().getFullYear()} Funn Pet Prints. Made for pets everywhere.</p>
        <p>Printed on demand & shipped by Printify — no warehouse required.</p>
      </div>
    </footer>
  );
}
