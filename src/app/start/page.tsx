import { Suspense } from "react";
import type { Metadata } from "next";
import { Loading } from "@/components/dashboard/Shell";
import { currentUserId } from "@/server/auth";
import { db } from "@/server/db";
import { StartForm } from "./StartForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function StartPage({ searchParams }: PageProps<"/start">) {
  return (
    <Suspense fallback={<Loading />}>
      <Start searchParams={searchParams} />
    </Suspense>
  );
}

async function Start({ searchParams }: Pick<PageProps<"/start">, "searchParams">) {
  const [userId, { error }] = await Promise.all([currentUserId(), searchParams]);
  const user = userId ? await db.user.findUnique({ where: { id: userId }, select: { name: true } }) : null;
  return <StartForm name={user?.name ?? null} failed={!!error} />;
}
