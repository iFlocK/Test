// Zurück-Knopf: wenn möglich zur vorherigen Seite, sonst zur Startseite.
document.getElementById("back").addEventListener("click", (e) => {
  if (history.length > 1 && document.referrer.startsWith(location.origin)) { e.preventDefault(); history.back(); }
});
