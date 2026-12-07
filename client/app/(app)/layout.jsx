import Sidebar from "../../components/Sidebar";
import Notifications from "../../components/Notifications";
import { Search } from "lucide-react";

export default function AppLayout({ children }) {
  return (
    <div className="mx-auto my-0 flex min-h-screen max-w-6xl flex-col overflow-hidden bg-blush-50/40 md:my-6 md:min-h-[calc(100vh-3rem)] md:flex-row md:rounded-3xl md:border md:border-blush-200 md:shadow-soft">
      <Sidebar />
      <main className="flex-1 p-5 md:p-8">
        <div className="mb-6 flex items-center gap-3">
          <label className="card flex flex-1 items-center gap-2 px-4 py-2 text-sm">
            <Search className="h-4 w-4 text-ink-soft" />
            <input className="w-full bg-transparent focus:outline-none" placeholder="Search anything..." />
          </label>
          <Notifications />
          <div className="grid h-10 w-10 place-items-center rounded-full bg-blush-300 font-semibold text-white">N</div>
        </div>
        {children}
      </main>
    </div>
  );
}
