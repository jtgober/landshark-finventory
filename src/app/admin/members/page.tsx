import Link from "next/link";
import { requireAdminPage } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import NavBar from "@/components/NavBar";
import Avatar from "@/components/Avatar";
import AdminToggle from "@/components/AdminToggle";
import RefreshProfileButton from "@/components/RefreshProfileButton";
import { isSafeAvatarUrl } from "@/lib/avatarUrl";

export default async function AdminMembersPage() {
  await requireAdminPage();

  const users = await prisma.user.findMany({
    select: { id: true, firstName: true, lastName: true, profileImageUrl: true, isAdmin: true },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
        <Link href="/admin" className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500">
          &larr; Back to admin
        </Link>
        <h1 className="text-2xl font-bold">Manage members</h1>
        <p className="mb-4 mt-1 text-sm text-gray-500">
          Make someone an admin, or refresh their photo, name and city from Strava. Photos also refresh by themselves
          once a day after a member logs an activity.
        </p>
        <ul className="divide-y divide-gray-200 overflow-hidden rounded-lg border bg-white">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-3 p-3 sm:p-4">
              <Avatar
                name={`${u.firstName ?? ""} ${u.lastName ?? ""}`.trim()}
                image={u.profileImageUrl}
                className="h-10 w-10 text-sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {`${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || "Club Member"}
                  {!isSafeAvatarUrl(u.profileImageUrl) && (
                    <span className="ml-2 text-xs font-normal text-gray-500">No Strava photo</span>
                  )}
                </p>
                <RefreshProfileButton userId={u.id} />
              </div>
              <AdminToggle userId={u.id} initialIsAdmin={u.isAdmin} />
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
