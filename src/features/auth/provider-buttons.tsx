import { GithubIcon, GoogleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Button } from "@/components/ui/button";
import { signInWithProvider } from "@/features/auth/actions";
import { enabledProviders } from "@/lib/auth";

/**
 * "Continue with Google / GitHub", for the providers that have credentials.
 * Renders nothing when there are none, and then the divider goes too.
 */
export function ProviderButtons() {
  const { google, github } = enabledProviders();
  const providers = [
    google && { id: "google", name: "Google", icon: GoogleIcon },
    github && { id: "github", name: "GitHub", icon: GithubIcon },
  ].filter((provider) => provider !== undefined);

  if (providers.length === 0) {
    return null;
  }

  return (
    <>
      <form action={signInWithProvider} className="flex flex-col gap-2">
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
            Continuar com {provider.name}
          </Button>
        ))}
      </form>
      <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        ou com email
      </p>
    </>
  );
}
