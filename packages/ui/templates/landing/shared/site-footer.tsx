import { Footer02, type Footer02Props } from "../../../blocks/footer-02/footer-02";
import { footer } from "./content";

/** The footer. Give it `onSubscribe` to send newsletter addresses to your own service. */
export function SiteFooter({ onSubscribe }: Pick<Footer02Props, "onSubscribe">) {
  return (
    <Footer02 {...footer} onSubscribe={onSubscribe} className="mt-11 border-border border-t" />
  );
}
