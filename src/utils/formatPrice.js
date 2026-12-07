// Posts store price as a plain number of dollars. Show it as "$5" for a
// whole-dollar amount, or "$4.50" when there are cents.
export const formatPrice = (price) => {
  if (price == null || price === "" || Number.isNaN(Number(price))) {
    return "";
  }

  const rounded = Math.round(Number(price) * 100) / 100;
  return `$${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(2)}`;
};
