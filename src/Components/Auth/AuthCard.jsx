import { UtensilsCrossed } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "../ui/card.jsx";

/**
 * Shared centered frame for the Login and Register pages: app logo, a
 * heading, the form (children), and a footer for the switch-page action.
 */
export default function AuthCard({ title, description, footer, children }) {
  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-10">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <span className="mx-auto mb-2 flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <UtensilsCrossed className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl">{title}</h1>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>

        <CardContent>{children}</CardContent>

        {footer && (
          <CardFooter className="justify-center gap-1 text-sm text-muted-foreground">{footer}</CardFooter>
        )}
      </Card>
    </main>
  );
}
