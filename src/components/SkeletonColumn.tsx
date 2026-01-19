import SkeletonCard from "./SkeletonCard";

export default function SkeletonColumn() {
  return (
    <div className="flex flex-col flex-shrink-0 w-80 bg-gray-100 rounded-lg p-4">
      <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
      <div className="space-y-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}
