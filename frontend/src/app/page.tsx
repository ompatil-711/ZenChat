import { redirect } from "next/navigation";
import { cookies } from "next/headers";

const page = async () => {
  // Cookie presence chooses the route; the User API still verifies the session.
  const cookieStore = await cookies();
  return redirect(cookieStore.get("token")?.value ? "/chat" : "/login");
};

export default page;
