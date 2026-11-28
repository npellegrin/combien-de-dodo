// /nouvel-an/
dodo("nouvel-an", {
  label: "le Nouvel An",
  emoji: "🎆",
  rank: 6,
  next: yearly((y) => day(y, 1, 1)),
});
