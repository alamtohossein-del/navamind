import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "wouter";

// Hosting answers this path with HTTP 404 while still serving the app.
const NOT_FOUND_PATH = "/404";

// Render for unknown routes and for items the server confirmed missing (e.g. `/page/:id`).
// The redirect is irreversible: never render while loading, on other errors, or before auth resolves.
export default function NotFound() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);

    // Full-page navigation: a client-side route change sends no request, so no 404 status.
    if (window.location.pathname.replace(/\/$/, "") !== NOT_FOUND_PATH) {
      window.location.replace(NOT_FOUND_PATH);
    }

    return () => robots.remove();
  }, []);

  const handleGoHome = () => {
    setLocation("/");
  };

  return (
    <div dir="rtl" className="min-h-screen w-full flex items-center justify-center bg-[#0a0f18] px-4 text-[#edf4f4]">
      <Card className="w-full max-w-lg shadow-2xl border border-[#213040] bg-[#111925] text-[#edf4f4]">
        <CardContent className="pt-10 pb-10 text-center">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-[#54e1c1]/10 rounded-full animate-pulse" />
              <AlertCircle className="relative h-16 w-16 text-[#54e1c1]" />
            </div>
          </div>

          <p className="text-xs uppercase tracking-[0.24em] text-[#6f858e] mb-3">NavaMind</p>
          <h1 className="text-4xl font-bold text-[#f3fbfa] mb-3">۴۰۴</h1>

          <h2 className="text-xl font-semibold text-[#e7f3f2] mb-4">
            صفحه پیدا نشد
          </h2>

          <p className="text-[#81929e] mb-8 leading-relaxed">
            صفحه‌ای که دنبال آن هستید وجود ندارد.
            <br />
            می‌توانید به اتاق فرمان برگردید.
          </p>

          <div
            id="not-found-button-group"
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Button
              onClick={handleGoHome}
              className="bg-[#54e1c1] hover:bg-[#82efd8] text-[#081218] px-6 py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
            >
              <Home className="w-4 h-4 ml-2" />
              بازگشت به اتاق فرمان
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
