import { ArrowLeftRight, Repeat, Tag } from "lucide-react";
import { Badge } from "../ui/badge.jsx";

// Badge variant + icon for each post transactionType, so the three types are
// distinguishable everywhere a post appears (feed card, post detail, map).
const TRANSACTION_STYLES = {
  "Swap Only": { variant: "swap", Icon: Repeat },
  "Sell Only": { variant: "sell", Icon: Tag },
  "Swap or Sell": { variant: "both", Icon: ArrowLeftRight },
};

export default function TransactionBadge({ type, className }) {
  if (!type) {
    return null;
  }

  const { variant, Icon } = TRANSACTION_STYLES[type] || { variant: "outline", Icon: null };

  return (
    <Badge variant={variant} className={className}>
      {Icon && <Icon aria-hidden="true" />}
      {type}
    </Badge>
  );
}
