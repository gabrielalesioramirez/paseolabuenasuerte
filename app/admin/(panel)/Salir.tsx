"use client";
import { supabaseNavegador } from "@/lib/supabase-browser";

export default function Salir() {
  return (
    <button
      className="mt-4 underline"
      onClick={async () => {
        await supabaseNavegador().auth.signOut();
        window.location.href = "/admin/login";
      }}
    >
      Salir
    </button>
  );
}
