export function ListingOwnership({ status }: { status: string }) {
  return <div className="text-xs text-muted-foreground">
    <p>{status === "verified" ? "Verified owner" : "Community-maintained listing"}</p>
    <p className="mt-1">{status === "verified" ? "Owner identity checked for listing management only; not a quality rating or recommendation." : "Owner verification concerns listing management only, not quality or recommendations."}</p>
  </div>;
}