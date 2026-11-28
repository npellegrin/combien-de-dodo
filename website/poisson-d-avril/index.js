// /poisson-d-avril/
dodo("poisson-d-avril", {
  label: "le poisson d'avril",
  emoji: "🐟",
  rank: 11,
  next: yearly((y) => day(y, 4, 1)),
});
