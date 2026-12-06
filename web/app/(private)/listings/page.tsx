import { ListingsPage } from "@/features/rooms/components/ListingsPage";

function one(value: string | string[] | undefined) {
    return Array.isArray(value) ? value[0] : value;
}

export default async function ListingsRoute({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const params = await searchParams;
    return <ListingsPage requestedListingId={one(params.listingId)} />;
}
