import { ContactsAccessLost } from "@/components/merchant/contacts-scroll-memory";
import { PageHeader } from "@/components/ui/workspace";

export default function ContactsNotFound() {
  return <div className="space-y-4">
    <ContactsAccessLost />
    <PageHeader title="Contacts indisponibles" description="Vérifiez votre accès ou revenez à l’accueil." />
  </div>;
}
