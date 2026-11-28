// /chandeleur/
dodo("chandeleur", {
  label: "la Chandeleur",
  emoji: "🥞",
  rank: 9,
  next: yearly((y) => day(y, 2, 2)),
});
