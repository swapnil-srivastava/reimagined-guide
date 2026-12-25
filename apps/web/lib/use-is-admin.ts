import { useEffect, useState } from "react";
import { supaClient } from "../supa-client";
import { useSession } from "./use-session";

/** True once the database confirms the signed-in user is an admin (is_admin()). */
export function useIsAdmin(): boolean {
  const { session } = useSession();
  const userId = session?.user?.id;
  const [adminId, setAdminId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    supaClient.rpc("is_admin").then(({ data }) => {
      if (active) setAdminId(data === true ? userId : null);
    });
    return () => { active = false; };
  }, [userId]);

  return !!userId && adminId === userId;
}
