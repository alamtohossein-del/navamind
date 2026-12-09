import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  Activity,
  ArrowUpLeft,
  Bot,
  Check,
  ChevronLeft,
  CircleDot,
  Clock3,
  Command,
  Cpu,
  Download,
  ExternalLink,
  Github,
  Globe2,
  HardDrive,
  History,
  LayoutDashboard,
  Link2,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Terminal,
  Timer,
  Trash2,
  Upload,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

type TaskStatus = "running" | "queued" | "done";
type TaskFilter = "all" | "active" | "done";

type Task = {
  id: number;
  title: string;
  detail: string;
  status: TaskStatus;
  progress: number;
  channel: string;
  time: string;
};

type TaskEvent = {
  id: number;
  event: string;
  detail: string;
  progress: number;
  createdAt: string | Date;
};

const initialTasks: Task[] = [
  {
    id: 1,
    title: "ساخت خلاصه معماری NavaMind",
    detail: "تحلیل ساختار پروژه و آماده‌سازی نقشه راه",
    status: "running",
    progress: 68,
    channel: "پنل وب",
    time: "اکنون",
  },
  {
    id: 2,
    title: "بررسی اتصال GitHub",
    detail: "بررسی دسترسی مخزن و وضعیت branch اصلی",
    status: "done",
    progress: 100,
    channel: "GitHub",
    time: "۸ دقیقه پیش",
  },
  {
    id: 3,
    title: "آماده‌سازی فضای تلگرام",
    detail: "پیکربندی اولیه کانال ورودی وظایف",
    status: "queued",
    progress: 12,
    channel: "Telegram",
    time: "در صف",
  },
];

const TASKS_STORAGE_KEY = "navamind.tasks.v1";

function loadLocalTasks(): Task[] {
  if (typeof window === "undefined") return initialTasks;
  try {
    const saved = window.localStorage.getItem(TASKS_STORAGE_KEY);
    if (!saved) return initialTasks;
    const parsed = JSON.parse(saved) as unknown;
    return Array.isArray(parsed) && parsed.length > 0 ? parsed as Task[] : initialTasks;
  } catch {
    return initialTasks;
  }
}

function isStoredTask(value: unknown): value is Task {
  if (!value || typeof value !== "object") return false;
  const task = value as Record<string, unknown>;
  return typeof task.id === "number" && typeof task.title === "string" &&
    typeof task.detail === "string" && typeof task.progress === "number" &&
    typeof task.channel === "string" && typeof task.time === "string" &&
    (task.status === "running" || task.status === "queued" || task.status === "done");
}

function toPersistedTask(task: Task) {
  return {
    clientId: String(task.id),
    title: task.title,
    detail: task.detail,
    status: task.status,
    progress: task.progress,
    channel: task.channel,
    taskTime: task.time,
  };
}

function fromPersistedTask(task: {
  id: number;
  clientId: string;
  title: string;
  detail: string;
  status: TaskStatus;
  progress: number;
  channel: string;
  taskTime: string;
}): Task {
  const clientId = Number(task.clientId);
  return {
    id: Number.isFinite(clientId) ? clientId : task.id,
    title: task.title,
    detail: task.detail,
    status: task.status,
    progress: task.progress,
    channel: task.channel,
    time: task.taskTime,
  };
}

const navItems = [
  { label: "اتاق فرمان", icon: LayoutDashboard },
  { label: "وظایف من", icon: Check },
  { label: "اتصال‌ها", icon: Link2 },
  { label: "تنظیمات", icon: Settings2 },
];

const quickPrompts = ["یک تحقیق کوتاه انجام بده", "یک issue برای GitHub بساز", "صف وظایف را مرتب کن"];

const statusCopy: Record<TaskStatus, { label: string; className: string }> = {
  running: { label: "در حال اجرا", className: "status-running" },
  queued: { label: "در صف", className: "status-queued" },
  done: { label: "تکمیل شده", className: "status-done" },
};

function eventLabel(event: string) {
  if (event === "running") return "شروع اجرا";
  if (event === "queued") return "در صف اجرا";
  if (event === "done" || event === "completed") return "تکمیل شد";
  if (event === "error") return "خطا در اجرا";
  return event;
}

function LogoMark({ small = false }: { small?: boolean }) {
  return (
    <div className={`logo-mark ${small ? "logo-mark-small" : ""}`} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}

function StatusBadge({ status }: { status: TaskStatus }) {
  const copy = statusCopy[status];
  return (
    <span className={`status-badge ${copy.className}`}>
      <CircleDot size={12} strokeWidth={2.5} />
      {copy.label}
    </span>
  );
}

function ToolRow({
  icon,
  name,
  detail,
  state,
  tone,
}: {
  icon: React.ReactNode;
  name: string;
  detail: string;
  state: string;
  tone: "green" | "purple" | "orange" | "blue";
}) {
  return (
    <div className="tool-row">
      <div className={`tool-icon tool-icon-${tone}`}>{icon}</div>
      <div className="tool-copy">
        <div className="tool-name-row">
          <strong>{name}</strong>
          <span className="tool-state"><span />{state}</span>
        </div>
        <span>{detail}</span>
      </div>
      <ChevronLeft size={16} className="tool-arrow" />
    </div>
  );
}

export default function Home() {
  const { isAuthenticated } = useAuth();
  const connectionsQuery = trpc.connections.status.useQuery(undefined, { staleTime: 60_000, gcTime: 10 * 60_000 });
  const latestCommitQuery = trpc.github.latestCommit.useQuery({ owner: "alamtohossein-del", repo: "navamind" }, {
    enabled: isAuthenticated,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 2 * 60_000,
    gcTime: 15 * 60_000,
  });
  const taskQuery = trpc.tasks.list.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 15_000,
    gcTime: 5 * 60_000,
  });
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const taskHistoryQuery = trpc.tasks.history.useQuery(
    { clientId: selectedTaskId === null ? "-" : String(selectedTaskId), limit: 50 },
    { enabled: isAuthenticated && selectedTaskId !== null, retry: false, refetchOnWindowFocus: false, staleTime: 15_000, gcTime: 5 * 60_000 },
  );
  const trpcUtils = trpc.useUtils();
  const taskUpsert = trpc.tasks.upsert.useMutation();
  const taskRemove = trpc.tasks.remove.useMutation();
  const taskExecute = trpc.tasks.execute.useMutation();
  const upsertTask = taskUpsert.mutateAsync;
  const connectionState = (key: "modelGateway" | "browserUse" | "github" | "telegram") =>
    connectionsQuery.data?.[key] ? "آماده" : "غیرفعال";
  const [tasks, setTasks] = useState<Task[]>(loadLocalTasks);
  const [prompt, setPrompt] = useState("");
  const [activeNav, setActiveNav] = useState("اتاق فرمان");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [taskFilter, setTaskFilter] = useState<TaskFilter>("all");
  const [serverSyncReady, setServerSyncReady] = useState(false);
  const [serverSyncError, setServerSyncError] = useState(false);
  const promptInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        promptInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
      } catch {
        setNotice("فضای ذخیره‌سازی مرورگر در دسترس نیست؛ وظایف فقط تا زمان بازبودن صفحه نگه داشته می‌شوند.");
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [tasks]);

  useEffect(() => {
    if (!isAuthenticated || taskQuery.isLoading || serverSyncReady) return;
    if (taskQuery.error) {
      setServerSyncError(true);
      setNotice("اتصال پایدار در دسترس نیست؛ Local mode فعال ماند.");
      return;
    }
    if (!taskQuery.data) return;

    const persistedTasks = taskQuery.data.map(fromPersistedTask);
    if (persistedTasks.length > 0) {
      setTasks(persistedTasks);
      setTaskFilter("all");
      setSelectedTaskId(current => current ?? persistedTasks[0].id);
    }
    setServerSyncReady(true);
  }, [isAuthenticated, serverSyncReady, taskQuery.data, taskQuery.error, taskQuery.isLoading]);

  useEffect(() => {
    if (!isAuthenticated || !serverSyncReady || serverSyncError || tasks.length === 0) return;
    const timer = window.setTimeout(() => {
      void Promise.all(tasks.map(task => upsertTask(toPersistedTask(task)))).catch(() => {
        setServerSyncError(true);
        setNotice("ذخیره‌سازی ابری موقتاً در دسترس نیست؛ داده‌های محلی حفظ شدند.");
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated, serverSyncReady, serverSyncError, tasks, upsertTask]);

  useEffect(() => {
    if (selectedTaskId !== null && !tasks.some(task => task.id === selectedTaskId)) {
      setSelectedTaskId(tasks[0]?.id ?? null);
    }
  }, [selectedTaskId, tasks]);

  const stats = useMemo(() => {
    const running = tasks.filter(task => task.status === "running").length;
    const done = tasks.filter(task => task.status === "done").length;
    return { running, done };
  }, [tasks]);
  const readyConnections = Object.values(connectionsQuery.data ?? {}).filter(Boolean).length;
  const todayLabel = new Intl.DateTimeFormat("fa-IR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

  const visibleTasks = useMemo(() => {
    if (taskFilter === "active") return tasks.filter(task => task.status !== "done");
    if (taskFilter === "done") return tasks.filter(task => task.status === "done");
    return tasks;
  }, [taskFilter, tasks]);

  const selectedTask = tasks.find(task => task.id === selectedTaskId);

  const removeTask = (task: Task) => {
    setTasks(current => current.filter(item => item.id !== task.id));
    setSelectedTaskId(current => current === task.id ? null : current);
    if (isAuthenticated && serverSyncReady && !serverSyncError) {
      void taskRemove.mutateAsync({ clientId: String(task.id) }).catch(() => {
        setNotice("حذف ابری انجام نشد؛ وظیفه از Local mode حذف شد.");
      });
    } else {
      setNotice("وظیفه از workspace حذف شد.");
    }
  };

  const retryTask = (task: Task) => {
    setSelectedTaskId(task.id);
    setTasks(current => current.map(item => item.id === task.id ? {
      ...item,
      status: "running",
      progress: 20,
      detail: "Hermes اجرای دوباره را آغاز کرد",
      time: "اکنون",
    } : item));
    if (isAuthenticated && serverSyncReady && !serverSyncError) {
      void taskExecute.mutateAsync({ clientId: String(task.id), title: task.title, detail: task.detail, channel: task.channel }).then(result => {
        setTasks(current => current.map(item => item.id === task.id ? { ...item, status: result.status, progress: result.status === "done" ? 100 : 20, detail: result.detail, time: result.status === "done" ? "همین حالا" : "در صف" } : item));
        void trpcUtils.tasks.history.invalidate({ clientId: String(task.id), limit: 50 });
        setNotice(result.status === "done" ? "وظیفه دوباره با موفقیت تکمیل شد." : "وظیفه برای تلاش دوباره در صف قرار گرفت.");
      }).catch(() => setNotice("تلاش دوباره در server انجام نشد؛ وضعیت Local mode حفظ شد."));
    } else {
      window.setTimeout(() => {
        setTasks(current => current.map(item => item.id === task.id ? { ...item, status: "done", progress: 100, detail: "وظیفه پس از تلاش دوباره تکمیل شد", time: "همین حالا" } : item));
        setNotice("وظیفه پس از تلاش دوباره تکمیل شد.");
      }, 1200);
    }
  };

  const removeMissingServerTasks = (nextTasks: Task[]) => {
    if (!isAuthenticated || !serverSyncReady || serverSyncError || !taskQuery.data) return;
    const nextIds = new Set(nextTasks.map(task => String(task.id)));
    void Promise.all(taskQuery.data.filter(task => !nextIds.has(task.clientId)).map(task => taskRemove.mutateAsync({ clientId: task.clientId })))
      .catch(() => setNotice("همگام‌سازی حذف‌های workspace کامل نشد؛ داده‌های محلی حفظ شدند."));
  };

  const submitTask = (event: FormEvent) => {
    event.preventDefault();
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) {
      setNotice("اول یک درخواست کوتاه برای NavaMind بنویسید.");
      return;
    }

    const taskId = Date.now();
    setSelectedTaskId(taskId);
    setTasks(current => [
      {
        id: taskId,
        title: cleanPrompt,
        detail: "Hermes درخواست را برای اجرا آماده می‌کند",
        status: "running",
        progress: 8,
        channel: "پنل وب",
        time: "اکنون",
      },
      ...current,
    ]);
    setPrompt("");
    setNotice("وظیفه به صف Hermes اضافه شد.");

    if (isAuthenticated && serverSyncReady && !serverSyncError) {
      void taskExecute.mutateAsync({
        clientId: String(taskId),
        title: cleanPrompt,
        detail: "Hermes درخواست را برای اجرا آماده می‌کند",
        channel: "پنل وب",
      }).then(result => {
        setTasks(current => current.map(task => task.id === taskId ? {
          ...task,
          progress: result.status === "done" ? 100 : 20,
          status: result.status,
          detail: result.detail,
          time: result.status === "done" ? "همین حالا" : "در صف",
        } : task));
        void trpcUtils.tasks.history.invalidate({ clientId: String(taskId), limit: 50 });
        setNotice(result.status === "done" ? "وظیفه با موفقیت تکمیل شد." : "وظیفه ثبت شد و در صف قرار گرفت.");
      }).catch(() => setNotice("اجرای server در دسترس نبود؛ وظیفه در Local mode باقی ماند."));
    } else {
      window.setTimeout(() => {
        setTasks(current => current.map(task => task.id === taskId ? { ...task, progress: 54, detail: "در حال آماده‌سازی مسیر اجرا" } : task));
      }, 850);
      window.setTimeout(() => {
        setTasks(current => current.map(task => task.id === taskId ? { ...task, progress: 100, status: "done", detail: "وظیفه در محیط NavaMind تکمیل شد", time: "همین حالا" } : task));
        setNotice("وظیفه با موفقیت تکمیل شد.");
      }, 2600);
    }
  };

  const selectPrompt = (value: string) => {
    setPrompt(value);
    setNotice("");
  };

  const exportWorkspace = () => {
    const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), tasks }, null, 2);
    const blobUrl = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = `navamind-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(blobUrl);
    setNotice("پشتیبان workspace محلی دانلود شد.");
  };

  const importWorkspace = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const payload = JSON.parse(await file.text()) as { tasks?: unknown };
        if (!Array.isArray(payload.tasks) || payload.tasks.length === 0 || !payload.tasks.every(isStoredTask)) {
          throw new Error("invalid workspace");
        }
        setTasks(payload.tasks);
        removeMissingServerTasks(payload.tasks);
        setTaskFilter("all");
        setNotice(`${payload.tasks.length} وظیفه از پشتیبان بازیابی شد.`);
      } catch {
        setNotice("این فایل پشتیبان معتبر NavaMind نیست.");
      }
    };
    input.click();
  };

  const resetWorkspace = () => {
    setTasks(initialTasks);
    removeMissingServerTasks(initialTasks);
    setTaskFilter("all");
    setNotice("داده‌های نمونه NavaMind دوباره بارگذاری شدند.");
  };

  const handleNav = (label: string) => {
    setActiveNav(label);
    setMobileMenuOpen(false);
    if (label === "وظایف من") {
      window.requestAnimationFrame(() => document.getElementById("tasks-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      setNotice("");
    } else if (label === "اتصال‌ها") {
      window.requestAnimationFrame(() => document.getElementById("system-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      setNotice("");
    } else if (label === "اتاق فرمان") {
      setNotice("");
    }
  };

  return (
    <div className="navamind-shell" dir="rtl">
      <aside className={`app-sidebar ${mobileMenuOpen ? "is-open" : ""}`}>
        <div className="sidebar-topline">
          <a href="/" className="brand-lockup" aria-label="NavaMind">
            <LogoMark />
            <span>
              <strong>NavaMind</strong>
              <small>اتاق فرمان هوشمند</small>
            </span>
          </a>
          <button className="icon-button mobile-close" onClick={() => setMobileMenuOpen(false)} aria-label="بستن منو">
            <X size={19} />
          </button>
        </div>

        <div className="workspace-chip">
          <span className="workspace-avatar">N</span>
          <span className="workspace-copy"><strong>فضای شخصی</strong><small>پروژه اصلی</small></span>
          <MoreHorizontal size={17} />
        </div>

        <nav className="main-nav" aria-label="ناوبری اصلی">
          <p className="nav-label">فضای کاری</p>
          {navItems.map(item => {
            const Icon = item.icon;
            const active = activeNav === item.label;
            return (
              <button key={item.label} className={`nav-item ${active ? "is-active" : ""}`} onClick={() => handleNav(item.label)}>
                <Icon size={18} strokeWidth={active ? 2.4 : 1.8} />
                <span>{item.label}</span>
                {item.label === "وظایف من" && <em>{tasks.length}</em>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-spacer" />

        <a
          className="github-card"
          href="https://github.com/alamtohossein-del/navamind"
          target="_blank"
          rel="noreferrer"
          aria-label="مشاهده مخزن NavaMind در GitHub"
        >
          <div className="github-card-icon"><Github size={19} /></div>
          <div>
            <strong>مخزن عمومی</strong>
            <span>همراه پروژه در GitHub</span>
          </div>
          <ExternalLink size={15} />
        </a>
        <div className="sidebar-footer">
          <span className={`online-dot ${readyConnections === 0 ? "is-offline" : ""}`} />
          <span>{readyConnections > 0 ? `${readyConnections} اتصال آماده است` : "اتصال‌ها نیاز به تنظیم دارند"}</span>
          <span className="version-tag">v0.1</span>
        </div>
      </aside>

      {mobileMenuOpen && <button className="sidebar-backdrop" aria-label="بستن منو" onClick={() => setMobileMenuOpen(false)} />}

      <main className="main-canvas">
        <header className="topbar">
          <button className="icon-button menu-trigger" onClick={() => setMobileMenuOpen(true)} aria-label="باز کردن منو"><Menu size={20} /></button>
          <div className="breadcrumb"><span>NavaMind</span><ChevronLeft size={15} /><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <span className="local-mode-pill"><HardDrive size={13} /> {serverSyncReady && !serverSyncError ? "Cloud sync" : "Local mode"}</span>
            <button className="install-button" onClick={() => setNotice("از منوی مرورگر گزینه نصب NavaMind را انتخاب کنید.")}><Plus size={16} /> نصب اپ</button>
            <button className="icon-button" aria-label="اعلان‌ها"><Radio size={18} /></button>
            <button className="user-avatar" onClick={() => { try { startLogin(); } catch { setNotice("ورود در محیط انتشار فعال می‌شود."); } }} aria-label="ورود به حساب">ح</button>
          </div>
        </header>

        <div className="content-wrap">
          {activeNav === "تنظیمات" && <section className="panel settings-panel">
            <div className="panel-heading"><div><p className="section-kicker">RUNTIME CONFIG</p><h2>تنظیمات اتصال‌ها</h2></div><button className="panel-icon-button" onClick={() => setActiveNav("اتاق فرمان")} aria-label="بازگشت به اتاق فرمان"><X size={15} /></button></div>
            <div className="settings-grid">
              {[
                ["پایگاه داده", connectionsQuery.data?.database, "DATABASE_URL"],
                ["Telegram", connectionsQuery.data?.telegram, "TELEGRAM_WEBHOOK_SECRET + TELEGRAM_USER_ID"],
                ["Browser Use", connectionsQuery.data?.browserUse, "BROWSER_USE_ENDPOINT + TOKEN + ALLOWED_DOMAINS"],
                ["Model Gateway", connectionsQuery.data?.modelGateway, "MODEL_GATEWAY_PROVIDER + ENDPOINT + MODEL"],
                ["GitHub", connectionsQuery.data?.github, "GITHUB_TOKEN + ALLOWED_REPOSITORIES"],
              ].map(([label, ready, envName]) => <div className="settings-row" key={String(label)}><div><strong>{label}</strong><small>{envName}</small></div><span className={ready ? "settings-ready" : "settings-disabled"}>{ready ? "آماده" : "غیرفعال"}</span></div>)}
            </div>
          </section>}
          <section className="welcome-row">
            <div>
              <p className="eyebrow"><span className="eyebrow-dot" /> {todayLabel}</p>
              <h1>چه چیزی را جلو ببریم؟</h1>
              <p className="welcome-subtitle">درخواستت را بنویس. NavaMind آن را به یک مسیر اجرایی روشن تبدیل می‌کند.</p>
            </div>
            <div className="engine-pill"><span className="pulse-dot" /> Hermes فعال است <ArrowUpLeft size={15} /></div>
          </section>

          <section className="command-panel">
            <div className="command-panel-glow" />
            <div className="command-heading"><div className="command-symbol"><Command size={19} /></div><span>فرمان جدید</span><span className="command-shortcut">⌘ K</span></div>
            <form onSubmit={submitTask}>
              <textarea ref={promptInputRef} value={prompt} onChange={event => setPrompt(event.target.value)} placeholder="مثلاً: یک برنامه انتشار برای نسخه اول محصولم آماده کن..." rows={3} aria-label="درخواست جدید" />
              <div className="command-footer">
                <div className="command-tools"><button type="button" className="text-tool"><Plus size={16} /> ابزار</button><button type="button" className="text-tool"><PaperclipIcon /> پیوست</button></div>
                <button type="submit" className="run-button" disabled={taskExecute.isPending}><span>{taskExecute.isPending ? "در حال اجرا..." : "وظیفه را اجرا کن"}</span><Send size={16} /></button>
              </div>
            </form>
            <div className="quick-prompts">{quickPrompts.map(item => <button key={item} onClick={() => selectPrompt(item)}>{item}<ArrowUpLeft size={13} /></button>)}</div>
          </section>

          {notice && <div className="notice-bar" role="status" aria-live="polite"><Sparkles size={16} />{notice}<button onClick={() => setNotice("")} aria-label="بستن پیام"><X size={15} /></button></div>}

          <section className="stats-grid" aria-label="خلاصه عملکرد">
            <div className="stat-card"><div className="stat-icon stat-icon-green"><Activity size={18} /></div><span>وظایف فعال</span><strong>{stats.running.toString().padStart(2, "0")}</strong><small><span className="trend-up">زنده</span> در workspace فعلی</small></div>
            <div className="stat-card"><div className="stat-icon stat-icon-purple"><Check size={18} /></div><span>تکمیل‌شده</span><strong>{stats.done}</strong><small><span className="trend-up">واقعی</span> از داده‌های ذخیره‌شده</small></div>
            <div className="stat-card"><div className="stat-icon stat-icon-orange"><Wrench size={18} /></div><span>اتصال‌های آماده</span><strong>{String(readyConnections).padStart(2, "0")}</strong><small><span className="status-word">{readyConnections > 0 ? "فعال" : "در انتظار تنظیم"}</span> در این لحظه</small></div>
            <div className="stat-card stat-card-accent"><div className="stat-orbit"><Zap size={18} /></div><span>زمان پاسخ میانگین</span><strong>—</strong><small><span className="trend-up">در حال جمع‌آوری</span> داده‌های اجرا</small></div>
          </section>

          <div className="dashboard-columns">
            <section className="panel tasks-panel" id="tasks-panel">
              <div className="panel-heading"><div><p className="section-kicker">LIVE FEED</p><h2>صف وظایف</h2></div><div className="task-panel-actions"><div className="task-filters"><button className={taskFilter === "all" ? "is-selected" : ""} onClick={() => setTaskFilter("all")}>همه</button><button className={taskFilter === "active" ? "is-selected" : ""} onClick={() => setTaskFilter("active")}>فعال</button><button className={taskFilter === "done" ? "is-selected" : ""} onClick={() => setTaskFilter("done")}>تکمیل‌شده</button></div><button className="panel-icon-button" onClick={exportWorkspace} aria-label="دانلود پشتیبان workspace"><Download size={15} /></button><button className="panel-icon-button" onClick={importWorkspace} aria-label="بازیابی workspace از فایل"><Upload size={15} /></button><button className="panel-icon-button" onClick={resetWorkspace} aria-label="بازگردانی داده‌های نمونه"><RotateCcw size={15} /></button></div></div>
              <div className="task-list">
                {visibleTasks.slice(0, 4).map(task => (
                  <article className={`task-item ${selectedTaskId === task.id ? "is-selected" : ""}`} key={task.id} onClick={() => setSelectedTaskId(task.id)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedTaskId(task.id); } }} role="button" tabIndex={0}>
                    <div className={`task-status-mark ${task.status}`}><TaskStatusIcon status={task.status} /></div>
                    <div className="task-main"><div className="task-title-line"><h3>{task.title}</h3><StatusBadge status={task.status} /></div><p>{task.detail}</p><div className="task-meta"><span><Clock3 size={13} />{task.time}</span><span><Globe2 size={13} />{task.channel}</span></div></div>
                    <div className="task-progress-wrap"><strong>{task.progress}%</strong><div className="task-progress"><span style={{ width: `${task.progress}%` }} /></div></div>
                    {task.status === "queued" && <button className="task-retry-button" onClick={event => { event.stopPropagation(); retryTask(task); }} aria-label={`اجرای دوباره وظیفه ${task.title}`}><RotateCcw size={13} /></button>}
                    <button className="task-delete-button" onClick={event => { event.stopPropagation(); removeTask(task); }} aria-label={`حذف وظیفه ${task.title}`}><Trash2 size={14} /></button>
                  </article>
                ))}
                {visibleTasks.length === 0 && <div className="empty-task-state"><Check size={18} /><span>در این فیلتر وظیفه‌ای وجود ندارد.</span></div>}
              </div>
              <div className="task-history">
                <div className="history-heading"><div><p className="section-kicker">APPEND-ONLY LOG</p><h3><History size={15} /> تاریخچهٔ وظیفه{selectedTask ? `: ${selectedTask.title}` : ""}</h3></div><span>{taskHistoryQuery.data?.length ?? 0} رویداد</span></div>
                {selectedTaskId === null && <div className="history-empty">برای مشاهدهٔ تاریخچه، یک وظیفه را انتخاب کنید.</div>}
                {selectedTaskId !== null && taskHistoryQuery.isLoading && <div className="history-empty">در حال دریافت تاریخچه...</div>}
                {selectedTaskId !== null && !taskHistoryQuery.isLoading && (taskHistoryQuery.data?.length ?? 0) === 0 && <div className="history-empty">هنوز رویدادی برای این وظیفه ثبت نشده است.</div>}
                {!!taskHistoryQuery.data?.length && <div className="history-timeline">{(taskHistoryQuery.data as TaskEvent[]).map(event => <div className="history-event" key={event.id}><span className={`history-dot history-dot-${event.event}`} /><div><strong>{eventLabel(event.event)}</strong><p>{event.detail}</p></div><time>{new Date(event.createdAt).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}</time><b>{event.progress}%</b></div>)}</div>}
              </div>
            </section>

            <section className="panel system-panel" id="system-panel">
              <div className="panel-heading"><div><p className="section-kicker">SYSTEM MAP</p><h2>نقشه سیستم</h2></div><span className="system-health"><span /> سالم</span></div>
              <div className="system-core"><div className="core-ring"><div className="core-inner"><Bot size={25} /><span>H</span></div></div><div><strong>Hermes Agent</strong><span>مدیریت وظایف و تصمیم‌ها</span></div></div>
              <div className="tool-list">
                <ToolRow icon={<Cpu size={17} />} name="Model gateway" detail="قابل تعویض · بدون قفل سرویس" state={connectionState("modelGateway")} tone="purple" />
                <ToolRow icon={<Globe2 size={17} />} name="Browser Use" detail="اجرای امن گردش‌کارهای وب" state={connectionState("browserUse")} tone="blue" />
                <ToolRow icon={<Github size={17} />} name="GitHub" detail="کد، نسخه‌بندی و مشارکت" state={connectionState("github")} tone="orange" />
                <ToolRow icon={<MessageCircle size={17} />} name="Telegram" detail="ورودی پیام و اعلان‌ها" state={connectionState("telegram")} tone="green" />
              </div>
              <button className="manage-connections" onClick={() => handleNav("اتصال‌ها")}><Settings2 size={16} /> مدیریت اتصال‌ها <ChevronLeft size={15} /></button>
            </section>
          </div>

          <section className="bottom-strip">
            <div className="activity-summary"><div className="activity-icon"><Timer size={18} /></div><div><strong>آخرین فعالیت</strong><span>{latestCommitQuery.data?.status === "ready" ? latestCommitQuery.data.message.split("\n")[0] : "بررسی وضعیت GitHub در انتظار ورود است."}</span></div><time>{latestCommitQuery.data?.status === "ready" && latestCommitQuery.data.date ? new Date(latestCommitQuery.data.date).toLocaleDateString("fa-IR") : "—"}</time></div>
            <div className="open-source-note"><Terminal size={17} /><span>NavaMind برای مشارکت عمومی آماده می‌شود.</span><a href="https://github.com/alamtohossein-del/navamind" target="_blank" rel="noreferrer">مشاهده GitHub <ExternalLink size={14} /></a></div>
          </section>
        </div>
      </main>
    </div>
  );
}

function TaskStatusIcon({ status }: { status: TaskStatus }) {
  if (status === "done") return <Check size={15} strokeWidth={3} />;
  if (status === "queued") return <Clock3 size={15} />;
  return <Play size={14} fill="currentColor" />;
}

function PaperclipIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>;
}
