import { redirect } from "next/navigation";

/** Publishing starts from the list of one's projects, where drafts wait to be finished. */
export default function Page() {
  redirect("/projectos/meus");
}
