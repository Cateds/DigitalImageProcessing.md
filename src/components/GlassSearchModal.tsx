import { useEffect, useRef, useState } from "react";
import { Search, X, FileText } from "lucide-react";

interface PagefindResultData {
  url: string;
  excerpt: string;
  meta?: { title?: string };
}

interface PagefindSearchResponse {
  results: { data: () => Promise<PagefindResultData> }[];
}

interface PagefindModule {
  search: (query: string) => Promise<PagefindSearchResponse>;
}

export default function GlassSearchModal({ base }: { base: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PagefindResultData[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "unavailable">("idle");
  const inputRef = useRef<HTMLInputElement>(null);
  const pagefindRef = useRef<PagefindModule | null>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("dip:open-search", onOpen);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("dip:open-search", onOpen);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const runSearch = async () => {
      const trimmed = query.trim();
      if (!trimmed) {
        setResults([]);
        setStatus("idle");
        return;
      }

      setStatus("loading");
      try {
        if (!pagefindRef.current) {
          const normalizedBase = base.endsWith("/") ? base : `${base}/`;
          const url = `${normalizedBase}pagefind/pagefind.js`;
          const mod = (await import(/* @vite-ignore */ url)) as PagefindModule;
          pagefindRef.current = mod;
        }
        const search = await pagefindRef.current.search(trimmed);
        const items = await Promise.all(search.results.slice(0, 8).map((r) => r.data()));
        if (!cancelled) {
          setResults(items);
          setStatus("idle");
        }
      } catch {
        if (!cancelled) {
          setResults([]);
          setStatus("unavailable");
        }
      }
    };

    const handle = window.setTimeout(runSearch, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [query, open, base]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[11vh] px-4 bg-black/28 dark:bg-black/52 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="搜索课程讲义"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      data-pagefind-ignore
    >
      <div className="w-full max-w-[600px] rounded-[28px] bg-[var(--md-surface-container-low)] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-5 h-[60px] border-b border-[var(--md-outline-variant)]">
          <Search className="size-4 text-[var(--md-primary)] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索讲义标题、公式或知识点…"
            className="w-full bg-transparent text-[14.5px] text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="关闭搜索"
            className="size-8 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md3-nav-hover cursor-pointer shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[54vh] overflow-y-auto p-3">
          {!query.trim() && (
            <p className="px-3 py-7 text-center text-sm text-[var(--md-on-surface-muted)]">
              输入关键词检索全部讲义与公式汇总，按 Esc 关闭
            </p>
          )}

          {status === "loading" && (
            <p className="px-3 py-7 text-center text-sm text-[var(--md-on-surface-variant)]">
              正在检索…
            </p>
          )}

          {status === "unavailable" && (
            <p className="px-4 py-7 text-center text-sm text-[var(--md-on-surface-variant)]">
              全文索引将在执行 <code className="font-mono text-xs">bun run build</code> 后由 Pagefind 自动生成。
            </p>
          )}

          {status === "idle" && query.trim() && results.length === 0 && (
            <p className="px-3 py-7 text-center text-sm text-[var(--md-on-surface-muted)]">
              未找到与「{query}」匹配的讲义内容
            </p>
          )}

          {results.length > 0 && (
            <ul className="space-y-1">
              {results.map((item) => (
                <li key={item.url}>
                  <a
                    href={item.url}
                    onClick={() => setOpen(false)}
                    className="block rounded-[16px] px-3.5 py-2.5 md3-nav-hover transition-colors no-underline"
                  >
                    <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--md-on-surface)]">
                      <FileText className="size-3.5 text-[var(--md-primary)] shrink-0" />
                      <span>{item.meta?.title ?? item.url}</span>
                    </div>
                    <p
                      className="mt-1 text-xs leading-relaxed text-[var(--md-on-surface-variant)] line-clamp-2 [&_mark]:bg-[var(--md-ochre-container)] [&_mark]:text-[var(--md-on-ochre-container)] [&_mark]:rounded [&_mark]:px-1"
                      dangerouslySetInnerHTML={{ __html: item.excerpt }}
                    />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
