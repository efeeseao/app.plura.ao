"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function CommentPermalink({ target }: { target?: string }) {
  const router = useRouter();
  useEffect(() => {
    function openHash() {
      const { pathname, search, hash } = window.location;
      const id = /^#comentario-([A-Za-z0-9_-]{1,64})$/.exec(hash)?.[1];
      if (!id) {
        return;
      }
      const comment = document.getElementById(`comentario-${id}`);
      if (comment) {
        if (target === id) {
          comment.scrollIntoView();
        }
        return;
      }
      const query = new URLSearchParams(search);
      if (query.get("comentario") !== id) {
        query.set("comentario", id);
        router.replace(`${pathname}?${query}${hash}`);
      }
    }
    openHash();
    window.addEventListener("hashchange", openHash);
    return () => {
      window.removeEventListener("hashchange", openHash);
    };
  }, [router, target]);
  return null;
}
