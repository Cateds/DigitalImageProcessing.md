import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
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
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PagefindResultData[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "unavailable">("idle");
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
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

  // Smooth mount -> enter -> exit -> unmount transition + scroll lock
  useEffect(() => {
    if (open) {
      setMounted(true);
      document.documentElement.setAttribute("data-search-open", "");
      const raf1 = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setVisible(true);
          inputRef.current?.focus({ preventScroll: true });
        });
      });
      return () => cancelAnimationFrame(raf1);
    }

    setVisible(false);
    document.documentElement.removeAttribute("data-search-open");
    const timer = window.setTimeout(() => setMounted(false), 220);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    return () => {
      document.documentElement.removeAttribute("data-search-open");
    };
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [results]);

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

  const onInputKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = (activeIndex + 1) % results.length;
      setActiveIndex(next);
      listRef.current?.querySelector<HTMLElement>(`[data-idx="${next}"]`)?.scrollIntoView({
        block: "nearest",
      });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = (activeIndex - 1 + results.length) % results.length;
      setActiveIndex(prev);
      listRef.current?.querySelector<HTMLElement>(`[data-idx="${prev}"]`)?.scrollIntoView({
        block: "nearest",
      });
    } else if (e.key === "Enter") {
      const target = results[activeIndex];
      if (!target) return;
      e.preventDefault();
      setOpen(false);
      window.location.href = target.url;
    }
  };

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-start justify-center pt-[8vh] sm:pt-[11vh] px-3 sm:px-4 bg-black/26 dark:bg-black/52 backdrop-blur-md transition-opacity duration-200 ease-out ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="搜索课程讲义"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      data-pagefind-ignore
    >
      <div
        className={`w-full max-w-[600px] rounded-[24px] bg-[var(--md-surface-container-low)] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.28)] overflow-hidden transition-all duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible
            ? "opacity-100 translate-y-0 scale-100"
            : "opacity-0 -translate-y-2.5 scale-[0.965]"
        }`}
      >
        <div className="flex items-center gap-3 px-4 sm:px-5 h-[56px] sm:h-[60px] border-b border-[var(--md-outline-variant)]">
          <Search className="size-4 text-[var(--md-primary)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="搜索讲义标题、公式或知识点…"
            className="dip-search-input w-full bg-transparent text-[14.5px] text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-muted)] outline-none focus:outline-none focus-visible:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="清空输入"
              className="size-7 rounded-full flex items-center justify-center text-[var(--md-on-surface-muted)] hover:text-[var(--md-on-surface)] md3-nav-hover cursor-pointer shrink-0"
            >
              <X className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="关闭搜索"
            className="px-2 py-1 rounded-[8px] bg-[var(--md-surface-container)] text-[10.5px] font-mono text-[var(--md-on-surface-muted)] hover:text-[var(--md-on-surface)] transition-colors cursor-pointer shrink-0"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto p-2.5 sm:p-3">
          {!query.trim() && (
            <p className="px-3 py-8 text-center text-sm text-[var(--md-on-surface-muted)]">
              输入关键词检索全部讲义与公式汇总
            </p>
          )}

          {status === "loading" && (
            <p className="px-3 py-8 text-center text-sm text-[var(--md-on-surface-variant)]">
              正在检索…
            </p>
          )}

          {status === "unavailable" && (
            <p className="px-4 py-8 text-center text-sm text-[var(--md-on-surface-variant)]">
              全文索引将在执行 <code className="font-mono text-xs">bun run build</code> 后由 Pagefind 自动生成。
            </p>
          )}

          {status === "idle" && query.trim() && results.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-[var(--md-on-surface-muted)]">
              未找到与「{query}」匹配的讲义内容
            </p>
          )}

          {results.length > 0 && (
            <ul ref={listRef} className="space-y-1">
              {results.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={item.url} data-idx={idx}>
                    <a
                      href={item.url}
                      onClick={() => setOpen(false)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`block rounded-[14px] px-3.5 py-2.5 transition-colors no-underline ${
                        isSelected
                          ? "bg-[var(--md-secondary-container)]"
                          : "hover:bg-[var(--md-surface-container)]"
                      }`}
                    >
                      <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--md-on-surface)]">
                        <FileText className="size-3.5 text-[var(--md-primary)] shrink-0" />
                        <span>{item.meta?.title ?? item.url}</span>
                      </div>
                      <p
                        className="mt-1 text-xs leading-relaxed text-[var(--md-on-surface-variant)] line-clamp-2 [&_mark]:bg-[var(--md-primary-container)] [&_mark]:text-[var(--md-on-primary-container)] [&_mark]:rounded [&_mark]:px-1"
                        dangerouslySetInnerHTML={{ __html: item.excerpt }}
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-4 px-5 py-2.5 border-t border-[var(--md-outline-variant)] text-[10.5px] font-mono text-[var(--md-on-surface-muted)]">
          <span className="inline-flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--md-surface-container)]">↑</kbd>
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--md-surface-container)]">↓</kbd>
            选择
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--md-surface-container)]">↵</kbd>
            打开
          </span>
          <span className="inline-flex items-center gap-1 ml-auto">
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--md-surface-container)]">Esc</kbd>
            关闭
          </span>
        </div>
      </div>
    </div>
  );
}
