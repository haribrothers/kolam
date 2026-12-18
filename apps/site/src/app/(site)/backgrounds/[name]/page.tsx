import { libraryItemRoute } from "@/components/effects/library-item-page";

// Every published background gets a page at build time; any other name is a 404.
export const dynamicParams = false;

const route = libraryItemRoute("backgrounds");

export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
