try {
  var saved = localStorage.getItem("ds-color-scheme");
  if (saved === "light" || saved === "dark") {
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.content = saved;
    }
  }
} catch {
  // Ignore storage access errors in restricted environments
}
