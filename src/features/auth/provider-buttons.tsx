import { GithubIcon, GoogleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Button } from "@/components/ui/button";
import { signInWithProvider } from "@/features/auth/actions";

const providers = [
  { id: "google", name: "Google", icon: GoogleIcon },
  { id: "github", name: "GitHub", icon: GithubIcon },
] as const;

/**
 * "Continue with Google / GitHub", side by side and always on the form. A provider without
 * credentials in the environment answers with a message saying so.
 */
export function ProviderButtons() {
  return (
    <>
      <form action={signInWithProvider} className="grid grid-cols-2 gap-2">
        {providers.map((provider) => (
          <Button
            key={provider.id}
            type="submit"
            name="provider"
            value={provider.id}
            variant="outline"
            size="lg"
            className="h-11 w-full"
          >
            <HugeiconsIcon icon={provider.icon} />
            <span className="sr-only">Continuar com </span>
            {provider.name}
          </Button>
        ))}
      </form>
      <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        ou com email
      </p>
    </>
  );
}
