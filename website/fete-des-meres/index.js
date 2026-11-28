// /fete-des-meres/: last Sunday of May, or first Sunday of June if that is Pentecost.
function mothersDay(y) {
  const d = sunday(y, 5, -1);
  const p = easter(y);
  const pentecost = day(y, p.getMonth() + 1, p.getDate() + 49);
  return d.getTime() === pentecost.getTime() ? sunday(y, 6, 1) : d;
}

dodo("fete-des-meres", {
  label: "la fête des mères",
  emoji: "💐",
  rank: 7,
  next: yearly(mothersDay),
});
