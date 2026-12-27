import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import ConnectButton from "@/components/ConnectButton";

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (session?.user) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4 py-10 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icons/icon-512.png"
        alt="Louisville Landsharks Multisport Club"
        width={512}
        height={512}
        className="mb-6 h-44 w-44 rounded-3xl shadow-sm ring-1 ring-gray-200 sm:h-52 sm:w-52"
      />
      <h1 className="mb-3 text-3xl font-bold text-shark-900 sm:text-4xl">Landshark Triathlon Club</h1>
      <p className="mb-8 text-gray-600">
        Connect your Strava account to show up on the club leaderboard and give kudos to your teammates. Only activities
        you record after connecting will appear; we don&apos;t pull in your history.
      </p>
      <ConnectButton />
    </main>
  );
}
