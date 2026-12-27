import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

import type messages from "../../messages/de.json";

export type Namespace = keyof typeof messages;

/**
 * Hands only the given message namespaces to the client components inside. The
 * root layout sends none, so public pages do not carry the texts of the whole
 * app. client-messages.test.ts checks that every route provides what it uses.
 */
export async function ClientMessages({
  namespaces,
  children,
}: {
  namespaces: Namespace[];
  children: ReactNode;
}) {
  const all = await getMessages();
  return (
    <NextIntlClientProvider
      messages={Object.fromEntries(namespaces.map((n) => [n, all[n]]))}
    >
      {children}
    </NextIntlClientProvider>
  );
}
