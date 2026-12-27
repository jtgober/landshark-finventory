import ShareTop5 from "@/components/ShareTop5";
import { clubYearCaption, type ClubYearReview } from "@/lib/clubYear";

/** "Share the club's year" button: the club Year in Review card with its Facebook caption. */
export default function ShareClubYear({ review, siteUrl }: { review: ClubYearReview; siteUrl: string }) {
  if (review.activities === 0) return null;
  return (
    <ShareTop5
      imageUrl={`/api/share/club-year?year=${review.year}`}
      caption={clubYearCaption(review, siteUrl)}
      filename={`landsharks-${review.year}-year-in-review.png`}
      title={`The club's ${review.year}`}
      buttonLabel="Share the club's year"
    />
  );
}
