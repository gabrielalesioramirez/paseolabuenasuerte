"use client";
import { supabaseNavegador } from "@/lib/supabase-browser";

export default function Salir({ className = "mt-4 underline" }: { className?: string }) {
  return (
    <button
      className={className}
      onClick={async () => {
        await supabaseNavegador().auth.signOut();
        window.location.href = "/admin/login";
      }}
    >
      Salir
    </button>
  );
}
