// Posts store prepDate as a "YYYY-MM-DD" string. Show it as "Dec 6"
// (adding the year only when it isn't the current one). Parsed as a local
// date so it doesn't shift a day in timezones west of UTC.
export const formatPrepDate = (prepDate) => {
  if (!prepDate) {
    return "";
  }

  const date = new Date(`${prepDate}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return prepDate;
  }

  const sameYear = date.getFullYear() === new Date().getFullYear();

  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
};
