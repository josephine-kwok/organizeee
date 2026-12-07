import { Sparkles } from "lucide-react";
export default function Logo({ big = false }) {
  return (
    <div className={`flex items-center gap-2 font-serif font-semibold ${big ? "text-5xl" : "text-xl"}`}>
      <Sparkles className={`text-blush-500 ${big ? "h-8 w-8" : "h-5 w-5"}`} /> Planly
    </div>
  );
}
