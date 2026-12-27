import { ClientMessages } from "@/components/client-messages";

export default function LoginLayout({ children }: LayoutProps<"/login">) {
  return (
    <ClientMessages namespaces={["Login", "PasswordReset", "TwoFactorLogin"]}>
      {children}
    </ClientMessages>
  );
}
