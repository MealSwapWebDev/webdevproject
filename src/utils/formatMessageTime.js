// Short, human-friendly timestamp for messages and conversation previews:
// just the time for today, otherwise the date and time (e.g. "Dec 6, 3:04 PM").
export const formatMessageTime = (date) => {
  if (!date) {
    return "";
  }

  const value = date instanceof Date ? date : new Date(date);
  const isToday = value.toDateString() === new Date().toDateString();

  return isToday
    ? value.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : value.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};
