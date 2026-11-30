import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getAccess } from "@/lib/access";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const access = await getAccess();
    if (!access || !access.authorized) throw redirect({ to: "/auth" });
    return { access };
  },
  component: () => <Outlet />,
});
