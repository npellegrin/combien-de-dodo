// /week-end/: today on Saturday and Sunday, otherwise next Saturday.
dodo("week-end", {
  label: "le week-end",
  emoji: "🛝",
  rank: 2,
  next: (t) => (t.getDay() % 6 === 0 ? t : nextWeekday(6)(t)),
  today: "C'est le week-end !",
});
