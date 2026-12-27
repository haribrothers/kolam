import { libraryPlaygroundRoute } from "@/components/effects/library-item-page";

// Every published item's playground at full width; any other name is a 404.
export const dynamicParams = false;

const route = libraryPlaygroundRoute("interactions");

export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
