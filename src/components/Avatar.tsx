import { isSafeAvatarUrl } from "@/lib/avatarUrl";
import { initials } from "@/lib/initials";

/** A member's Strava photo, or their initials on club blue when they haven't set one. Decorative: the name is always shown next to it. */
export default function Avatar({ name, image, className }: { name: string; image: string | null; className: string }) {
  // Strava gives members without a photo a placeholder path ("avatar/athlete/large.png"), not a real image address.
  if (isSafeAvatarUrl(image)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 select-none items-center justify-center rounded-full bg-shark-100 font-display font-semibold text-shark-800 ${className}`}
    >
      {initials(name)}
    </span>
  );
}
