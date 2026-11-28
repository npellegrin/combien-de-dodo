// /halloween/
dodo("halloween", {
  label: "Halloween",
  emoji: "🎃",
  rank: 5,
  next: yearly((y) => day(y, 10, 31)),
});
