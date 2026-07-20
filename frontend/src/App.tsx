import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  BriefcaseBusiness,
  BookOpen,
  Boxes,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  FilePenLine,
  FileText,
  Folder,
  FolderPlus,
  Home,
  Link2,
  Mail,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Share2,
  Sparkles,
  Star,
  Phone,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { api } from "./api";
import type { Page, Space } from "./types";

type View =
  | "home"
  | "knowledge"
  | "team"
  | "tasks"
  | "settings"
  | "help"
  | "favorites"
  | "recent"
  | "drafts"
  | "archive";
type Task = { id: number; text: string; done: boolean };
export type Draft = { pageId: number; spaceId: number; title: string; content: string; updatedAt: string; expiresAt: string };
type Comment = { id: number; text: string; author: string; createdAt: string; parentId?: number | null; reactions?: Record<string, number>; myReactions?: string[] };
type Feedback = "yes" | "no" | null;
type Contact = { initials: string; name: string; role: string; position: string; email: string; phone: string };
const TEAM_CONTACTS: Contact[] = [
  { initials: "АК", name: "Алексей Крылов", role: "Владелец", position: "Руководитель продукта", email: "a.krylov@minerva.team", phone: "+7 (999) 120-45-10" },
  { initials: "МС", name: "Мария Соколова", role: "Редактор", position: "Ведущий редактор базы знаний", email: "m.sokolova@minerva.team", phone: "+7 (999) 245-18-32" },
  { initials: "ДВ", name: "Денис Волков", role: "Участник", position: "Продуктовый аналитик", email: "d.volkov@minerva.team", phone: "+7 (999) 378-62-04" },
];
const DRAFT_STORAGE_KEY = "sfera-drafts-v1";
const SESSION_STORAGE_KEY = "sfera-session-v1";
const DRAFT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
type SessionState = { view: View; spaceId: number | null; pageId: number | null; editingPageId: number | null };
const activeDrafts = (drafts: Draft[], now = Date.now()) => drafts.filter((draft) => Date.parse(draft.expiresAt) > now);
const brandedAuthor = (author: string) => author === "Команда Сферы" ? "Команда Minerva" : author;
const fmt = (date: string) =>
  new Intl.DateTimeFormat("ru", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
const nav: [View, string, typeof Home][] = [
  ["home", "Главная", Home],
  ["knowledge", "База знаний", BookOpen],
  ["team", "Команда", Users],
  ["settings", "Настройки", Settings],
];
function stored<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
}

function parentChain(page: Page, pages: Page[]) {
  const byId = new Map(pages.map((item) => [item.id, item]));
  const seen = new Set<number>([page.id]);
  const chain: Page[] = [];
  let parentId = page.parentId;
  while (parentId !== null && !seen.has(parentId)) {
    const parent = byId.get(parentId);
    if (!parent) break;
    chain.unshift(parent);
    seen.add(parent.id);
    parentId = parent.parentId;
  }
  return chain;
}

function GlobalRail({
  view,
  onNavigate,
  onSearch,
  onCreate,
}: {
  view: View;
  onNavigate: (v: View) => void;
  onSearch: () => void;
  onCreate: () => void;
}) {
  const [accountOpen, setAccountOpen] = useState(false);
  const [profile, setProfile] = useState(() =>
    stored("sfera-profile", {
      name: "Алексей Крылов",
      email: "alexey@minerva.team",
      status: "В сети",
    }),
  );
  const [savedProfile, setSavedProfile] = useState(false);
  const initials =
    profile.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((x) => x[0])
      .join("")
      .toUpperCase() || "АК";
  const saveProfile = () => {
    localStorage.setItem("sfera-profile", JSON.stringify(profile));
    setSavedProfile(true);
    window.setTimeout(() => setSavedProfile(false), 1500);
  };
  return (
    <nav className="global-rail" aria-label="Главная навигация">
      <div className="mark">
        <span>◯</span>
        <b>Minerva</b>
      </div>
      <button aria-label="Поиск" onClick={onSearch}>
        <Search />
      </button>
      <button aria-label="Создать" onClick={onCreate}>
        <Plus />
      </button>
      <i />
      {nav.map(([id, label, Icon]) => (
        <button
          aria-label={label}
          title={label}
          className={view === id ? "active" : ""}
          key={id}
          onClick={() => onNavigate(id)}
        >
          <Icon />
        </button>
      ))}
      <div className="rail-bottom">
        <button
          aria-label="Помощь"
          className={view === "help" ? "active" : ""}
          onClick={() => onNavigate("help")}
        >
          <CircleHelp />
        </button>
        <div className="account-wrap">
          <button
            aria-label="Аккаунт"
            aria-expanded={accountOpen}
            className="avatar"
            onClick={() => setAccountOpen((v) => !v)}
          >
            {initials}
          </button>
          {accountOpen ? (
            <section
              className="account-popover"
              aria-label="Настройки аккаунта"
            >
              <header>
                <span>{initials}</span>
                <div>
                  <b>{profile.name}</b>
                  <small>{profile.status}</small>
                </div>
                <button
                  aria-label="Закрыть аккаунт"
                  onClick={() => setAccountOpen(false)}
                >
                  <X />
                </button>
              </header>
              <label>
                Имя
                <input
                  aria-label="Имя профиля"
                  value={profile.name}
                  onChange={(e) =>
                    setProfile((v) => ({ ...v, name: e.target.value }))
                  }
                />
              </label>
              <label>
                Почта
                <input
                  aria-label="Почта профиля"
                  type="email"
                  value={profile.email}
                  onChange={(e) =>
                    setProfile((v) => ({ ...v, email: e.target.value }))
                  }
                />
              </label>
              <label>
                Статус
                <select
                  aria-label="Статус профиля"
                  value={profile.status}
                  onChange={(e) =>
                    setProfile((v) => ({ ...v, status: e.target.value }))
                  }
                >
                  <option>В сети</option>
                  <option>Не беспокоить</option>
                  <option>Отошёл</option>
                </select>
              </label>
              <footer>
                <button
                  onClick={() => {
                    setAccountOpen(false);
                    onNavigate("settings");
                  }}
                >
                  Настройки
                </button>
                <button className="profile-save" onClick={saveProfile}>
                  {savedProfile ? "Сохранено" : "Сохранить"}
                </button>
              </footer>
            </section>
          ) : null}
        </div>
      </div>
    </nav>
  );
}

function PageRow({
  page,
  pages,
  selected,
  onSelect,
  onCreateChild,
  selectionMode,
  selectedIds,
  onToggle,
  depth = 0,
}: {
  page: Page;
  pages: Page[];
  selected: number | null;
  onSelect: (id: number) => void;
  onCreateChild: (parentId: number, folder: boolean, title?: string) => void;
  selectionMode: boolean;
  selectedIds: Set<number>;
  onToggle: (id: number) => void;
  depth?: number;
}) {
  const children = pages.filter((p) => p.parentId === page.id);
  const [open, setOpen] = useState(true);
  const [childForm, setChildForm] = useState(false);
  const [childName, setChildName] = useState("");
  const activate = () => {
    if (selectionMode) onToggle(page.id);
    else if (page.folder) setOpen((v) => !v);
    else onSelect(page.id);
  };
  const submit = () => {
    if (!childName.trim()) return;
    onCreateChild(page.id, false, childName);
    setChildForm(false);
    setChildName("");
    setOpen(true);
  };
  return (
    <>
      <div
        className={`page-row ${selectionMode ? "selecting" : ""} ${selected === page.id ? "selected" : ""} ${selectedIds.has(page.id) ? "checked" : ""} ${page.folder ? "folder-row" : ""}`}
        style={{ paddingLeft: 12 + depth * 18 }}
        onClick={activate}
      >
        {selectionMode ? (
          <input
            className="row-select"
            type="checkbox"
            aria-label={`Выбрать ${page.folder ? "папку" : "статью"} ${page.title}`}
            checked={selectedIds.has(page.id)}
            onClick={(e) => e.stopPropagation()}
            onChange={() => onToggle(page.id)}
          />
        ) : null}
        {page.folder || children.length ? (
          <button
            aria-label={open ? "Свернуть" : "Развернуть"}
            onClick={(e) => {
              e.stopPropagation();
              setOpen((v) => !v);
            }}
          >
            {open ? <ChevronDown /> : <ChevronRight />}
          </button>
        ) : (
          <span />
        )}
        {page.folder ? <Folder /> : <FileText />}
        <em>{page.title}</em>
        {page.folder && !selectionMode ? (
          <button
            className="folder-add"
            aria-label={`Создать страницу в папке ${page.title}`}
            onClick={(e) => {
              e.stopPropagation();
              setChildForm(true);
              setOpen(true);
            }}
          >
            <Plus />
          </button>
        ) : null}
      </div>
      {childForm && !selectionMode ? (
        <div
          className="child-page-form"
          style={{ marginLeft: 28 + depth * 18 }}
        >
          <FileText />
          <input
            aria-label={`Название страницы в папке ${page.title}`}
            autoFocus
            value={childName}
            onChange={(e) => setChildName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
              if (e.key === "Escape") setChildForm(false);
            }}
            placeholder="Название страницы"
          />
          <button disabled={!childName.trim()} onClick={submit}>
            Создать
          </button>
          <button
            aria-label="Отменить создание страницы"
            onClick={() => setChildForm(false)}
          >
            <X />
          </button>
        </div>
      ) : null}
      {open
        ? children.map((c) => (
            <PageRow
              key={c.id}
              page={c}
              pages={pages}
              selected={selected}
              onSelect={onSelect}
              onCreateChild={onCreateChild}
              selectionMode={selectionMode}
              selectedIds={selectedIds}
              onToggle={onToggle}
              depth={depth + 1}
            />
          ))
        : null}
    </>
  );
}

function Sidebar({
  spaces,
  pages,
  spaceId,
  selected,
  view,
  onView,
  onSpace,
  onSelect,
  onCreate,
  onSearch,
  onArchiveMany,
  onArchiveSpace,
  draftCount,
  searchRef,
}: {
  spaces: Space[];
  pages: Page[];
  spaceId: number | null;
  selected: number | null;
  view: View;
  onView: (v: View) => void;
  onSpace: (id: number) => void;
  onSelect: (id: number) => void;
  onCreate: () => void;
  onSearch: (q: string) => void;
  onArchiveMany: (ids: number[]) => void;
  onArchiveSpace: (id: number) => void;
  draftCount: number;
  searchRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [nodes, setNodes] = useState(pages);
  const [q, setQ] = useState("");
  const [folderForm, setFolderForm] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  useEffect(() => setNodes(pages), [pages]);
  const roots = nodes.filter((p) => p.parentId === null);
  const toggleNode = (id: number) =>
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const closeSelection = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  };
  const archiveSelected = () => {
    if (!selectedIds.size) return;
    onArchiveMany([...selectedIds]);
    closeSelection();
  };
  const createNode = async (
    parentId: number | null,
    folder: boolean,
    titleInput?: string,
  ) => {
    if (!spaceId) return;
    const title = (
      titleInput ??
      window.prompt("Название страницы", "Новая страница") ??
      ""
    ).trim();
    if (!title) return;
    try {
      const created = await api.create(spaceId, {
        title,
        content: folder ? "" : "<p>Начните писать здесь…</p>",
        parentId,
        folder,
        author: "Вы",
      });
      setNodes((v) => [...v, created]);
      if (folder) {
        setFolderForm(false);
        setFolderName("");
      } else onSelect(created.id);
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Не удалось создать элемент",
      );
    }
  };
  return (
    <aside className="sidebar">
      <header>
        <h2>Пространства</h2>
        <button aria-label="Создать страницу" onClick={onCreate}>
          <Plus />
        </button>
      </header>
      <label className="search">
        <Search />
        <input
          ref={searchRef}
          value={q}
          placeholder="Найти страницу"
          onChange={(e) => {
            setQ(e.target.value);
            onSearch(e.target.value);
          }}
        />
        <kbd>⌘K</kbd>
      </label>
      <section className="shortcuts">
        <button
          className={view === "favorites" ? "selected" : ""}
          onClick={() => onView("favorites")}
        >
          <Star />
          Избранное
        </button>
        <button
          className={view === "recent" ? "selected" : ""}
          onClick={() => onView("recent")}
        >
          <Clock3 />
          Недавние
        </button>
        <button
          className={view === "drafts" ? "selected" : ""}
          onClick={() => onView("drafts")}
        >
          <FilePenLine />
          Черновики
          {draftCount ? <sup>{draftCount}</sup> : null}
        </button>
      </section>
      <p className="caption">Все пространства</p>
      <div className="spaces">
        {spaces.map((s) => (
          <div className="space-item" key={s.id}>
            <button className={spaceId === s.id ? "selected" : ""} onClick={() => onSpace(s.id)}>
              <BookOpen />
              <span><b>{s.name}</b><small>{s.description}</small></span>
            </button>
            <button className="space-archive" aria-label={`Архивировать пространство ${s.name}`} title="Перенести пространство в архив" onClick={() => onArchiveSpace(s.id)}>
              <Archive />
            </button>
          </div>
        ))}
      </div>
      <div className="tree-head">
        <span>
          <Folder />
          Страницы
        </span>
        <div>
          {selectionMode ? (
            <button
              aria-label="Отменить выбор"
              title="Отменить выбор"
              onClick={closeSelection}
            >
              <X />
            </button>
          ) : (
            <button
              aria-label="Выбрать несколько"
              title="Выбрать несколько"
              onClick={() => setSelectionMode(true)}
            >
              <CheckSquare />
            </button>
          )}
          <button
            aria-label="Создать папку"
            title="Создать папку"
            onClick={() => setFolderForm(true)}
          >
            <FolderPlus />
          </button>
          <button
            aria-label="Добавить страницу"
            title="Добавить страницу"
            onClick={onCreate}
          >
            <Plus />
          </button>
        </div>
      </div>
      {selectionMode ? (
        <div
          className="bulk-actions"
          role="toolbar"
          aria-label="Действия с выбранными"
        >
          <span>Выбрано: {selectedIds.size}</span>
          <button disabled={!selectedIds.size} onClick={archiveSelected}>
            <Archive />В архив
          </button>
        </div>
      ) : null}
      {folderForm ? (
        <div className="folder-form">
          <Folder />
          <input
            aria-label="Название новой папки"
            autoFocus
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") createNode(null, true, folderName);
              if (e.key === "Escape") setFolderForm(false);
            }}
            placeholder="Название папки"
          />
          <button
            disabled={!folderName.trim()}
            onClick={() => createNode(null, true, folderName)}
          >
            Создать
          </button>
          <button
            aria-label="Отменить создание папки"
            onClick={() => {
              setFolderForm(false);
              setFolderName("");
            }}
          >
            <X />
          </button>
        </div>
      ) : null}
      <div className="tree">
        {roots.map((p) => (
          <PageRow
            key={p.id}
            page={p}
            pages={nodes}
            selected={selected}
            onSelect={onSelect}
            onCreateChild={createNode}
            selectionMode={selectionMode}
            selectedIds={selectedIds}
            onToggle={toggleNode}
          />
        ))}
      </div>
      <button
        className={`archive-link ${view === "archive" ? "selected" : ""}`}
        onClick={() => onView("archive")}
      >
        <Archive />
        Архив
      </button>
    </aside>
  );
}

function Toc({ html }: { html: string }) {
  const titles = useMemo(
    () =>
      [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((m) =>
        m[1].replace(/<[^>]+>/g, ""),
      ),
    [html],
  );
  return (
    <aside className="toc">
      <b>Содержание</b>
      <a className="current">На этой странице</a>
      {titles.map((t, i) => (
        <a key={t}>
          {i + 1}. {t}
        </a>
      ))}
    </aside>
  );
}

export function Editor({
  page,
  onSaved,
  ancestors = [],
  onNavigate = () => {},
  favorite = false,
  onFavorite = () => {},
  onArchive = () => {},
  draft,
  onDraftChange = () => {},
  onDraftSaved = () => {},
  initiallyEditing = false,
  onEditingChange = () => {},
}: {
  page: Page;
  onSaved: (p: Page) => void;
  ancestors?: Page[];
  onNavigate?: (id: number) => void;
  favorite?: boolean;
  onFavorite?: () => void;
  onArchive?: () => void;
  draft?: Draft;
  onDraftChange?: (draft: Draft) => void;
  onDraftSaved?: (pageId: number) => void;
  initiallyEditing?: boolean;
  onEditingChange?: (editing: boolean) => void;
}) {
  const [editing, setEditing] = useState(Boolean(draft) || initiallyEditing);
  const [title, setTitle] = useState(draft?.title ?? page.title);
  const [content, setContent] = useState(draft?.content ?? page.content);
  const [status, setStatus] = useState(draft ? "Черновик восстановлен" : "Сохранено");
  const [dirty, setDirty] = useState(Boolean(draft));
  const [more, setMore] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [comments, setComments] = useState<Comment[]>(() =>
    stored(`sfera-comments-${page.id}`, []),
  );
  const [feedback, setFeedback] = useState<Feedback>(() =>
    stored(`sfera-feedback-${page.id}`, null),
  );
  const [copyStatus, setCopyStatus] = useState("Скопировать ссылку");
  const commentsRef = useRef<HTMLElement | null>(null);
  const commentInputRef = useRef<HTMLTextAreaElement | null>(null);
  const versionRef = useRef(page.version);
  const emergencyDraftRef = useRef({ title: draft?.title ?? page.title, content: draft?.content ?? page.content, dirty: Boolean(draft) });
  useEffect(() => {
    setTitle(draft?.title ?? page.title);
    setContent(draft?.content ?? page.content);
    setEditing(Boolean(draft) || initiallyEditing);
    setStatus(draft ? "Черновик восстановлен" : "Сохранено");
    setDirty(Boolean(draft));
    setComments(stored(`sfera-comments-${page.id}`, []));
    setFeedback(stored(`sfera-feedback-${page.id}`, null));
    setShareOpen(false);
    setCommentDraft("");
    setReplyTo(null);
    setCopyStatus("Скопировать ссылку");
    versionRef.current = page.version;
    emergencyDraftRef.current = { title: draft?.title ?? page.title, content: draft?.content ?? page.content, dirty: Boolean(draft) };
  }, [page.id]);
  useEffect(() => {
    const preserveBeforeUnload = () => {
      const current = emergencyDraftRef.current;
      if (!current.dirty) return;
      const updatedAt = new Date().toISOString();
      onDraftChange({ pageId: page.id, spaceId: page.spaceId, title: current.title, content: current.content, updatedAt, expiresAt: new Date(Date.now() + DRAFT_TTL_MS).toISOString() });
    };
    window.addEventListener("beforeunload", preserveBeforeUnload);
    return () => window.removeEventListener("beforeunload", preserveBeforeUnload);
  }, [onDraftChange, page.id, page.spaceId]);
  const persist = useCallback(
    async (nextTitle: string, nextContent: string) => {
      setStatus("Сохраняем…");
      try {
        const updated = await api.update(page.id, {
          title: nextTitle,
          content: nextContent,
          version: versionRef.current,
          author: brandedAuthor(page.author),
        });
        versionRef.current = updated.version;
        onSaved(updated);
        onDraftSaved(page.id);
        emergencyDraftRef.current = { title: updated.title, content: updated.content, dirty: false };
        setDirty(false);
        setStatus("Сохранено");
      } catch (e) {
        setStatus(e instanceof Error ? e.message : "Ошибка сохранения");
      }
    },
    [onDraftSaved, onSaved, page.author, page.id],
  );
  const markChanged = (nextTitle: string, nextContent: string) => {
    emergencyDraftRef.current = { title: nextTitle, content: nextContent, dirty: true };
    setDirty(true);
    setStatus("Есть изменения");
    const updatedAt = new Date().toISOString();
    onDraftChange({ pageId: page.id, spaceId: page.spaceId, title: nextTitle, content: nextContent, updatedAt, expiresAt: new Date(Date.now() + DRAFT_TTL_MS).toISOString() });
  };
  const saveNow = () => {
    if (!dirty) return;
    return persist(title, content);
  };
  const saveComments = (next: Comment[]) => {
    setComments(next);
    localStorage.setItem(`sfera-comments-${page.id}`, JSON.stringify(next));
  };
  const addComment = () => {
    const text = commentDraft.trim();
    if (!text) return;
    saveComments([
      ...comments,
      { id: Date.now(), text, author: "Вы", createdAt: new Date().toISOString(), parentId: replyTo?.id ?? null, reactions: {}, myReactions: [] },
    ]);
    setCommentDraft("");
    setReplyTo(null);
  };
  const openComments = () => {
    commentsRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    window.setTimeout(() => commentInputRef.current?.focus(), 0);
  };
  const reactToComment = (commentId: number, emoji: string) => {
    saveComments(comments.map((comment) => {
      if (comment.id !== commentId) return comment;
      const mine = new Set(comment.myReactions ?? []);
      const active = mine.has(emoji);
      if (active) mine.delete(emoji); else mine.add(emoji);
      return { ...comment, myReactions: [...mine], reactions: { ...(comment.reactions ?? {}), [emoji]: Math.max(0, (comment.reactions?.[emoji] ?? 0) + (active ? -1 : 1)) } };
    }));
  };
  const vote = (value: Exclude<Feedback, null>) => {
    const next = feedback === value ? null : value;
    setFeedback(next);
    localStorage.setItem(`sfera-feedback-${page.id}`, JSON.stringify(next));
  };
  const copyLink = async () => {
    try {
      await navigator.clipboard?.writeText(location.href);
      setCopyStatus("Ссылка скопирована");
    } catch {
      setCopyStatus("Не удалось скопировать");
    }
  };
  return (
    <main className="document">
      <div className="crumbs">
        <BookOpen />
        <span>База знаний</span>
        {ancestors.map((parent) => (
          <span className="crumb-part" key={parent.id}>
            <ChevronRight />
            <button
              aria-label={`Открыть родителя ${parent.title}`}
              onClick={() => onNavigate(parent.id)}
            >
              {parent.title}
            </button>
          </span>
        ))}
        <ChevronRight />
        <span className="crumb-current">{page.title}</span>
      </div>
      <div className="doc-actions">
        <div className="people">
          <span>АК</span>
          <span>МС</span>
          <span>+3</span>
        </div>
        <button
          aria-label="Комментарии"
          title={`${comments.length} комментариев`}
          onClick={openComments}
        >
          <MessageSquare />
          {comments.length ? <sup>{comments.length}</sup> : null}
        </button>
        <button
          aria-label={favorite ? "Убрать из избранного" : "В избранное"}
          className={favorite ? "is-favorite" : ""}
          onClick={onFavorite}
        >
          <Star fill={favorite ? "currentColor" : "none"} />
        </button>
        <div className="more-wrap">
          <button
            aria-label="Другие действия"
            onClick={() => setMore((v) => !v)}
          >
            <MoreHorizontal />
          </button>
          {more ? (
            <div className="action-menu">
              <button onClick={onArchive}>
                <Archive />В архив
              </button>
            </div>
          ) : null}
        </div>
        <button
          className="edit"
          disabled={editing && (!dirty || status === "Сохраняем…")}
          onClick={editing ? saveNow : () => {
            setEditing(true);
            onEditingChange(true);
          }}
        >
          {editing ? "Сохранить" : "Редактировать"}
        </button>
        <button className="share" onClick={() => setShareOpen(true)}>
          <Share2 />
          Поделиться
        </button>
      </div>
      <div className="meta">
        <FileText />
        Обновлено {fmt(page.updatedAt)} · {brandedAuthor(page.author)}{" "}
        <i role="status">{status}</i>
      </div>
      <article>
        {editing ? (
          <>
            <input
              aria-label="Заголовок страницы"
              className="title-input"
              value={title}
              onChange={(e) => {
                const next = e.target.value;
                setTitle(next);
                markChanged(next, content);
              }}
            />
            <div className="toolbar">
              <b>H1</b>
              <b>H2</b>
              <b>B</b>
              <i>I</i>
              <span />
            </div>
            <div
              aria-label="Содержимое страницы"
              className="editor"
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => {
                const next = e.currentTarget.innerHTML;
                setContent(next);
                markChanged(title, next);
              }}
              dangerouslySetInnerHTML={{ __html: content }}
            />
          </>
        ) : (
          <>
            <h1>{page.title}</h1>
            <div
              className="content"
              dangerouslySetInnerHTML={{ __html: page.content }}
            />
          </>
        )}
      </article>
      <div className="doc-footer">
        <span>Эта страница была полезной?</span>
        <button
          className={feedback === "yes" ? "feedback-active" : ""}
          aria-pressed={feedback === "yes"}
          onClick={() => vote("yes")}
        >
          👍 Да
        </button>
        <button
          className={feedback === "no" ? "feedback-active" : ""}
          aria-pressed={feedback === "no"}
          onClick={() => vote("no")}
        >
          👎 Нет
        </button>
        <i />
        <button onClick={openComments}>
          <MessageSquare />
          Комментировать
        </button>
        <button onClick={copyLink}>
          <Link2 />
          {copyStatus}
        </button>
      </div>
      <section className="comments-section" ref={commentsRef} aria-labelledby="comments-title">
        <header><div><h2 id="comments-title">Комментарии</h2><p>{comments.length} к странице «{page.title}»</p></div></header>
        {replyTo ? <div className="reply-banner"><span>Ответ для <b>{replyTo.author}</b>: {replyTo.text}</span><button aria-label="Отменить ответ" onClick={() => setReplyTo(null)}><X /></button></div> : null}
        <footer>
          <textarea ref={commentInputRef} aria-label={replyTo ? "Ответ на комментарий" : "Новый комментарий"} value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); addComment(); } }} placeholder={replyTo ? "Напишите ответ…" : "Напишите комментарий…"} />
          <button disabled={!commentDraft.trim()} onClick={addComment}><MessageSquare />{replyTo ? "Ответить" : "Добавить"}</button>
        </footer>
        <div className="comments-list">
          {comments.length ? comments.filter((comment) => !comment.parentId).map((comment) => (
            <div className="comment-thread" key={comment.id}>
              <article>
                <span>{comment.author.slice(0, 2).toUpperCase()}</span>
                <div><b>{comment.author}</b><small>{fmt(comment.createdAt)}</small><p>{comment.text}</p><div className="comment-actions">{["👍", "❤️", "🎉"].map((emoji) => <button className={comment.myReactions?.includes(emoji) ? "active" : ""} aria-label={`Поставить реакцию ${emoji} на комментарий ${comment.text}`} aria-pressed={comment.myReactions?.includes(emoji) ?? false} key={emoji} onClick={() => reactToComment(comment.id, emoji)}>{emoji}{comment.reactions?.[emoji] ? ` ${comment.reactions[emoji]}` : ""}</button>)}<button onClick={() => { setReplyTo(comment); setCommentDraft(""); commentInputRef.current?.focus(); }}>Ответить</button></div></div>
                <button aria-label={`Удалить комментарий ${comment.text}`} onClick={() => saveComments(comments.filter((item) => item.id !== comment.id && item.parentId !== comment.id))}><Trash2 /></button>
              </article>
              <div className="comment-replies">{comments.filter((reply) => reply.parentId === comment.id).map((reply) => <article key={reply.id}><span>{reply.author.slice(0, 2).toUpperCase()}</span><div><b>{reply.author}</b><small>{fmt(reply.createdAt)}</small><p><i>Ответ для {comment.author}</i>{reply.text}</p><div className="comment-actions">{["👍", "❤️", "🎉"].map((emoji) => <button className={reply.myReactions?.includes(emoji) ? "active" : ""} aria-label={`Поставить реакцию ${emoji} на комментарий ${reply.text}`} aria-pressed={reply.myReactions?.includes(emoji) ?? false} key={emoji} onClick={() => reactToComment(reply.id, emoji)}>{emoji}{reply.reactions?.[emoji] ? ` ${reply.reactions[emoji]}` : ""}</button>)}</div></div><button aria-label={`Удалить комментарий ${reply.text}`} onClick={() => saveComments(comments.filter((item) => item.id !== reply.id))}><Trash2 /></button></article>)}</div>
            </div>
          )) : <div className="comments-empty">Комментариев пока нет. Начните обсуждение.</div>}
        </div>
      </section>
      {shareOpen ? (
        <div className="modal-backdrop" role="presentation">
          <section className="share-modal" role="dialog" aria-modal="true" aria-labelledby="share-title">
            <header><div><h2 id="share-title">Поделиться страницей</h2><p>Скопируйте ссылку и отправьте её коллегам.</p></div><button aria-label="Закрыть публикацию" onClick={() => setShareOpen(false)}><X /></button></header>
            <label>Ссылка на страницу<div><input aria-label="Ссылка на страницу" readOnly value={location.href}/><button onClick={copyLink}><Link2 />{copyStatus}</button></div></label>
          </section>
        </div>
      ) : null}
    </main>
  );
}

function PageCollection({
  title,
  icon: Icon,
  pages,
  empty,
  onOpen,
  action,
}: {
  title: string;
  icon: typeof Star;
  pages: Page[];
  empty: string;
  onOpen: (id: number) => void;
  action?: (id: number) => void;
}) {
  return (
    <main className="workspace-view">
      <div className="view-heading">
        <Icon />
        <div>
          <h1>{title}</h1>
          <p>{pages.length} страниц</p>
        </div>
      </div>
      {pages.length ? (
        <div className="page-cards">
          {pages.map((p) => (
            <button key={p.id} onClick={() => onOpen(p.id)}>
              <FileText />
              <span>
                <b>{p.title}</b>
                <small>Обновлено {fmt(p.updatedAt)}</small>
              </span>
              {action ? (
                <i
                  onClick={(e) => {
                    e.stopPropagation();
                    action(p.id);
                  }}
                >
                  Восстановить
                </i>
              ) : (
                <ChevronRight />
              )}
            </button>
          ))}
        </div>
      ) : (
        <div className="view-empty">
          <Icon />
          <h2>{empty}</h2>
          <p>Здесь появятся страницы после первого действия.</p>
        </div>
      )}
    </main>
  );
}

function WorkspaceView({
  view,
  pages,
  onCreate,
  onOpen,
}: {
  view: View;
  pages: Page[];
  onCreate: () => void;
  onOpen: (id: number) => void;
}) {
  const [tasks, setTasks] = useState<Task[]>(() =>
    stored("sfera-tasks", [
      { id: 1, text: "Подготовить структуру базы знаний", done: false },
    ]),
  );
  const [newTask, setNewTask] = useState("");
  const [apps, setApps] = useState<Record<string, boolean>>(() =>
    stored("sfera-apps", {}),
  );
  const [compact, setCompact] = useState(() => stored("sfera-compact", false));
  const [notifications, setNotifications] = useState(() =>
    stored("sfera-notifications", true),
  );
  const [sidebarTextScale, setSidebarTextScale] = useState(() => stored("sfera-sidebar-text-scale", 1));
  const [articleTextScale, setArticleTextScale] = useState(() => stored("sfera-article-text-scale", 1));
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  useEffect(() => {
    localStorage.setItem("sfera-tasks", JSON.stringify(tasks));
  }, [tasks]);
  useEffect(() => {
    localStorage.setItem("sfera-apps", JSON.stringify(apps));
  }, [apps]);
  useEffect(() => {
    document.body.classList.toggle("compact", compact);
  }, [compact]);
  useEffect(() => {
    document.body.style.setProperty("--sidebar-text-scale", String(sidebarTextScale));
    localStorage.setItem("sfera-sidebar-text-scale", JSON.stringify(sidebarTextScale));
  }, [sidebarTextScale]);
  useEffect(() => {
    document.body.style.setProperty("--article-text-scale", String(articleTextScale));
    localStorage.setItem("sfera-article-text-scale", JSON.stringify(articleTextScale));
  }, [articleTextScale]);
  const addTask = () => {
    if (newTask.trim()) {
      setTasks((v) => [
        ...v,
        { id: Date.now(), text: newTask.trim(), done: false },
      ]);
      setNewTask("");
    }
  };
  if (view === "home")
    return (
      <main className="workspace-view">
        <div className="hero">
          <span>Рабочее пространство</span>
          <h1>Добрый день, Алексей</h1>
          <p>
            Продолжите работу со знаниями команды или создайте новую страницу.
          </p>
          <button onClick={onCreate}>
            <Plus />
            Создать страницу
          </button>
        </div>
        <h2>Быстрый доступ</h2>
        <div className="dashboard-grid">
          <button onClick={onCreate}>
            <FileText />
            <b>Новая страница</b>
            <small>Зафиксировать идею или решение</small>
          </button>
          <button onClick={() => pages[0] && onOpen(pages[0].id)}>
            <Clock3 />
            <b>Продолжить работу</b>
            <small>{pages[0]?.title ?? "Страниц пока нет"}</small>
          </button>
          <div>
            <CheckSquare />
            <b>Открытые задачи</b>
            <strong>{tasks.filter((t) => !t.done).length}</strong>
          </div>
        </div>
      </main>
    );
  if (view === "team")
    return (
      <main className="workspace-view">
        <div className="view-heading">
          <Users />
          <div>
            <h1>Команда</h1>
            <p>Участники пространства</p>
          </div>
        </div>
        <div className="member-list">
          {TEAM_CONTACTS.map((contact) => (
            <button className="member-card" aria-label={`Открыть контакт ${contact.name}`} key={contact.name} onClick={() => setSelectedContact(contact)}>
              <span>{contact.initials}</span>
              <b>{contact.name}</b>
              <small>{contact.role}</small>
              <ChevronRight />
            </button>
          ))}
        </div>
        {selectedContact ? (
          <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedContact(null); }}>
            <section className="contact-modal" role="dialog" aria-modal="true" aria-labelledby="contact-title">
              <header>
                <span>{selectedContact.initials}</span>
                <div><h2 id="contact-title">{selectedContact.name}</h2><p>{selectedContact.role}</p></div>
                <button aria-label="Закрыть контакт" onClick={() => setSelectedContact(null)}><X /></button>
              </header>
              <dl>
                <div><dt><BriefcaseBusiness />Должность</dt><dd>{selectedContact.position}</dd></div>
                <div><dt><Mail />Почта</dt><dd>{selectedContact.email}</dd></div>
                <div><dt><Phone />Телефон</dt><dd>{selectedContact.phone}</dd></div>
              </dl>
            </section>
          </div>
        ) : null}
      </main>
    );
  if (view === "tasks")
    return (
      <main className="workspace-view">
        <div className="view-heading">
          <CheckSquare />
          <div>
            <h1>Задачи</h1>
            <p>{tasks.filter((t) => !t.done).length} в работе</p>
          </div>
        </div>
        <div className="task-add">
          <input
            aria-label="Новая задача"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTask()}
            placeholder="Что нужно сделать?"
          />
          <button onClick={addTask}>
            <Plus />
            Добавить
          </button>
        </div>
        <div className="task-list">
          {tasks.map((t) => (
            <label key={t.id}>
              <input
                type="checkbox"
                checked={t.done}
                onChange={() =>
                  setTasks((v) =>
                    v.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
                  )
                }
              />
              <span className={t.done ? "done" : ""}>{t.text}</span>
              <button
                aria-label="Удалить задачу"
                onClick={() => setTasks((v) => v.filter((x) => x.id !== t.id))}
              >
                <Trash2 />
              </button>
            </label>
          ))}
        </div>
      </main>
    );
  if (view === "settings")
    return (
      <main className="workspace-view">
        <div className="view-heading">
          <Settings />
          <div>
            <h1>Настройки</h1>
            <p>Персонализация Сферы</p>
          </div>
        </div>
        <div className="settings-list">
          <label>
            <span>
              <b>Компактный режим</b>
              <small>Показывать больше информации на экране</small>
            </span>
            <input
              type="checkbox"
              checked={compact}
              onChange={(e) => {
                setCompact(e.target.checked);
                localStorage.setItem(
                  "sfera-compact",
                  JSON.stringify(e.target.checked),
                );
                document.body.classList.toggle("compact", e.target.checked);
              }}
            />
          </label>
          <label>
            <span>
              <b>Уведомления</b>
              <small>Напоминать об изменениях страниц</small>
            </span>
            <input aria-label="Уведомления" type="checkbox" checked={notifications} onChange={(event) => { setNotifications(event.target.checked); localStorage.setItem("sfera-notifications", JSON.stringify(event.target.checked)); }} />
          </label>
          <label className="font-size-setting">
            <span><b>Текст боковой панели</b><small>Размер навигации, папок и названий страниц</small></span>
            <div className="font-size-control"><input aria-label="Размер текста боковой панели" type="range" min="0.85" max="1.3" step="0.05" value={sidebarTextScale} onInput={(event) => setSidebarTextScale(Number(event.currentTarget.value))}/><output>{Math.round(sidebarTextScale * 100)}%</output></div>
          </label>
          <label className="font-size-setting">
            <span><b>Текст статьи</b><small>Размер заголовков и содержимого документа</small></span>
            <div className="font-size-control"><input aria-label="Размер текста статьи" type="range" min="0.85" max="1.3" step="0.05" value={articleTextScale} onInput={(event) => setArticleTextScale(Number(event.currentTarget.value))}/><output>{Math.round(articleTextScale * 100)}%</output></div>
          </label>
        </div>
        <section className="settings-section" aria-labelledby="apps-settings-title">
          <div className="settings-section-heading">
            <Boxes />
            <div>
              <h2 id="apps-settings-title">Приложения</h2>
              <p>Подключения рабочего пространства</p>
            </div>
          </div>
          <div className="integration-grid">
            {["Календарь", "Облачный диск", "Командный чат"].map((name, index) => (
              <div key={name}>
                <span>{["📅", "☁️", "💬"][index]}</span>
                <b>{name}</b>
                <small>{apps[name] ? "Подключено" : "Не подключено"}</small>
                <button
                  className={apps[name] ? "connected" : ""}
                  onClick={() => setApps((current) => ({ ...current, [name]: !current[name] }))}
                >
                  {apps[name] ? "Отключить" : "Подключить"}
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>
    );
  return (
    <main className="workspace-view">
      <div className="view-heading">
        <CircleHelp />
        <div>
          <h1>Помощь</h1>
          <p>Ответы и быстрый старт</p>
        </div>
      </div>
      <div className="faq">
        <details open>
          <summary>Как создать страницу?</summary>
          <p>
            Нажмите «+» в левой панели. Новая страница создаётся внутри текущей
            выбранной страницы.
          </p>
        </details>
        <details>
          <summary>Как добавить страницу в избранное?</summary>
          <p>Откройте документ и нажмите на звезду в правой верхней части.</p>
        </details>
        <details>
          <summary>Где найти удалённые материалы?</summary>
          <p>
            Архив находится внизу панели пространства. Страницу можно
            восстановить одним нажатием.
          </p>
        </details>
      </div>
    </main>
  );
}

export function App() {
  const restoredSession = useRef(
    stored<SessionState>(SESSION_STORAGE_KEY, {
      view: "knowledge",
      spaceId: null,
      pageId: null,
      editingPageId: null,
    }),
  ).current;
  const [spaces, setSpaces] = useState<Space[]>([]),
    [spaceId, setSpaceId] = useState<number | null>(restoredSession.spaceId),
    [pages, setPages] = useState<Page[]>([]),
    [selected, setSelected] = useState<number | null>(restoredSession.pageId),
    [page, setPage] = useState<Page | null>(null),
    [loading, setLoading] = useState(true),
    [menu, setMenu] = useState(false),
    [error, setError] = useState<string | null>(null),
    [view, setView] = useState<View>(restoredSession.view ?? "knowledge");
  const [editingPageId, setEditingPageId] = useState<number | null>(restoredSession.editingPageId);
  const [favorites, setFavorites] = useState<number[]>(() =>
    stored("sfera-favorites", []),
  );
  const [recent, setRecent] = useState<number[]>(() =>
    stored("sfera-recent", []),
  );
  const [archived, setArchived] = useState<number[]>(() =>
    stored("sfera-archived", []),
  );
  const [drafts, setDrafts] = useState<Draft[]>(() => {
    const current = activeDrafts(stored<Draft[]>(DRAFT_STORAGE_KEY, []));
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(current));
    return current;
  });
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ view, spaceId, pageId: selected, editingPageId } satisfies SessionState),
    );
  }, [editingPageId, selected, spaceId, view]);
  useEffect(() => {
    const cleanup = window.setInterval(() => {
      setDrafts((current) => {
        const next = activeDrafts(current);
        if (next.length === current.length) return current;
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
    }, 60 * 60 * 1000);
    return () => window.clearInterval(cleanup);
  }, []);
  useEffect(() => {
    api
      .spaces()
      .then((s) => {
        setSpaces(s);
        const firstActive = s.find((space) => !space.archived);
        const restoredSpace = s.find(
          (space) => space.id === restoredSession.spaceId && !space.archived,
        );
        setSpaceId(restoredSpace?.id ?? firstActive?.id ?? null);
      })
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : "Не удалось загрузить пространства",
        ),
      )
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (!spaceId) return;
    let active = true;
    api
      .pages(spaceId)
      .then((p) => {
        if (!active) return;
        setPages(p);
        setSelected((v) =>
          v && p.some((x) => x.id === v) ? v : (p[0]?.id ?? null),
        );
      })
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : "Не удалось загрузить страницы",
        ),
      );
    return () => {
      active = false;
    };
  }, [spaceId]);
  useEffect(() => {
    if (!selected) return;
    let active = true;
    api
      .page(selected)
      .then((p) => {
        if (active) setPage(p);
      })
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : "Не удалось загрузить страницу",
        ),
      );
    return () => {
      active = false;
    };
  }, [selected]);
  const open = (id: number) => {
    setSelected(id);
    setEditingPageId((current) => (current === id ? current : null));
    setView("knowledge");
    setMenu(false);
    setRecent((v) => {
      const next = [id, ...v.filter((x) => x !== id)].slice(0, 10);
      localStorage.setItem("sfera-recent", JSON.stringify(next));
      return next;
    });
  };
  const create = async () => {
    if (!spaceId) return;
    try {
      setError(null);
      const p = await api.create(spaceId, {
        title: "Новая страница",
        content: "<p>Начните писать здесь…</p>",
        parentId: selected,
        author: "Вы",
      });
      setPages((v) => [...v, p]);
      open(p.id);
      setPage(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось создать страницу");
    }
  };
  const saved = (p: Page) => {
    setPage(p);
    setPages((v) => v.map((x) => (x.id === p.id ? p : x)));
  };
  const saveDraft = useCallback((draft: Draft) => {
    setDrafts((current) => {
      const next = [draft, ...current.filter((item) => item.pageId !== draft.pageId)];
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  const removeDraft = useCallback((pageId: number) => {
    setDrafts((current) => {
      const next = current.filter((draft) => draft.pageId !== pageId);
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  const openDraft = (draft: Draft) => {
    if (spaceId !== draft.spaceId) setSpaceId(draft.spaceId);
    setSelected(draft.pageId);
    setView("knowledge");
    setMenu(false);
  };
  const search = useCallback(
    async (q: string) => {
      try {
        if (!q.trim()) {
          if (spaceId) setPages(await api.pages(spaceId));
          return;
        }
        setPages(await api.search(q));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Ошибка поиска");
      }
    },
    [spaceId],
  );
  const toggleFavorite = () => {
    if (!page) return;
    setFavorites((v) => {
      const next = v.includes(page.id)
        ? v.filter((x) => x !== page.id)
        : [page.id, ...v];
      localStorage.setItem("sfera-favorites", JSON.stringify(next));
      return next;
    });
  };
  const archiveMany = (ids: number[]) => {
    const all = new Set(ids);
    let changed = true;
    while (changed) {
      changed = false;
      for (const item of pages) {
        if (item.parentId !== null && all.has(item.parentId) && !all.has(item.id)) {
          all.add(item.id);
          changed = true;
        }
      }
    }
    const archivedIds = [...all];
    setArchived((v) => {
      const next = [...new Set([...v, ...archivedIds])];
      localStorage.setItem("sfera-archived", JSON.stringify(next));
      return next;
    });
    if (selected !== null && all.has(selected)) {
      setSelected(null);
      setPage(null);
    }
    setView("archive");
  };
  const archive = () => {
    if (page) archiveMany([page.id]);
  };
  const restore = (id: number) =>
    setArchived((v) => {
      const next = v.filter((x) => x !== id);
      localStorage.setItem("sfera-archived", JSON.stringify(next));
      return next;
    });
  const archiveSpace = async (id: number) => {
    try {
      setError(null);
      const updated = await api.updateSpace(id, { archived: true });
      const nextSpaces = spaces.map((space) => (space.id === id ? updated : space));
      setSpaces(nextSpaces);
      if (spaceId === id) {
        const next = nextSpaces.find((space) => !space.archived);
        setSpaceId(next?.id ?? null);
        setSelected(null);
        setPage(null);
      }
      setView("archive");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось архивировать пространство");
    }
  };
  const restoreSpace = async (id: number) => {
    try {
      setError(null);
      const updated = await api.updateSpace(id, { archived: false });
      setSpaces((current) => current.map((space) => (space.id === id ? updated : space)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось восстановить пространство");
    }
  };
  if (loading)
    return (
      <div className="splash">
        <Sparkles />
        <b>Minerva</b>
        <span>Открываем пространство знаний…</span>
      </div>
    );
  const visiblePages = pages.filter((p) => !archived.includes(p.id));
  let content;
  if (view === "knowledge")
    content =
      page && !archived.includes(page.id) ? (
        <>
          <Editor
            page={page}
            onSaved={saved}
            ancestors={parentChain(page, pages)}
            onNavigate={open}
            favorite={favorites.includes(page.id)}
            onFavorite={toggleFavorite}
            onArchive={archive}
            draft={drafts.find((draft) => draft.pageId === page.id)}
            onDraftChange={saveDraft}
            onDraftSaved={removeDraft}
            initiallyEditing={editingPageId === page.id}
            onEditingChange={(editing) =>
              setEditingPageId(editing ? page.id : null)
            }
          />
          <Toc html={page.content} />
        </>
      ) : (
        <div className="empty">
          <BookOpen />
          <h1>Создайте первую страницу</h1>
          <button onClick={create}>Создать страницу</button>
        </div>
      );
  else if (view === "favorites")
    content = (
      <PageCollection
        title="Избранное"
        icon={Star}
        pages={pages.filter(
          (p) => favorites.includes(p.id) && !archived.includes(p.id),
        )}
        empty="Избранных страниц пока нет"
        onOpen={open}
      />
    );
  else if (view === "recent")
    content = (
      <PageCollection
        title="Недавние"
        icon={Clock3}
        pages={recent
          .map((id) => pages.find((p) => p.id === id))
          .filter((p): p is Page => Boolean(p && !archived.includes(p.id)))}
        empty="История пока пуста"
        onOpen={open}
      />
    );
  else if (view === "drafts")
    content = (
      <main className="workspace-view">
        <div className="view-heading"><FilePenLine /><div><h1>Черновики</h1><p>{drafts.length} незавершённых статей</p></div></div>
        <div className="draft-notice">Черновики хранятся 30 дней с момента последнего изменения.</div>
        {drafts.length ? <div className="draft-list">
          {drafts.map((draft) => <button key={draft.pageId} onClick={() => openDraft(draft)}><FilePenLine /><span><b>{draft.title || "Без названия"}</b><small>Изменён {fmt(draft.updatedAt)} · удалится {fmt(draft.expiresAt)}</small></span><ChevronRight /></button>)}
        </div> : <div className="view-empty"><FilePenLine /><h2>Черновиков нет</h2><p>Несохранённые изменения статей появятся здесь.</p></div>}
      </main>
    );
  else if (view === "archive")
    content = (
      <main className="workspace-view">
        <div className="view-heading"><Archive /><div><h1>Архив</h1><p>Пространства и страницы</p></div></div>
        <section className="archive-section" aria-labelledby="archived-spaces-title">
          <h2 id="archived-spaces-title">Пространства</h2>
          {spaces.some((space) => space.archived) ? <div className="archived-space-list">
            {spaces.filter((space) => space.archived).map((space) => <div key={space.id}><BookOpen /><span><b>{space.name}</b><small>{space.description}</small></span><button onClick={() => restoreSpace(space.id)}>Восстановить</button></div>)}
          </div> : <p className="archive-empty">Архивных пространств пока нет</p>}
        </section>
        <section className="archive-section" aria-labelledby="archived-pages-title">
          <h2 id="archived-pages-title">Страницы</h2>
          {pages.some((p) => archived.includes(p.id)) ? <div className="page-cards">{pages.filter((p) => archived.includes(p.id)).map((p) => <button key={p.id} onClick={() => open(p.id)}><FileText /><span><b>{p.title}</b><small>Обновлено {fmt(p.updatedAt)}</small></span><i onClick={(event) => { event.stopPropagation(); restore(p.id); }}>Восстановить</i></button>)}</div> : <p className="archive-empty">Архивных страниц пока нет</p>}
        </section>
      </main>
    );
  else
    content = (
      <WorkspaceView
        view={view}
        pages={visiblePages}
        onCreate={create}
        onOpen={open}
      />
    );
  return (
    <div className="app">
      <button
        aria-label={menu ? "Закрыть меню" : "Открыть меню"}
        className="mobile-menu"
        onClick={() => setMenu((v) => !v)}
      >
        {menu ? <X /> : <Menu />}
      </button>
      <GlobalRail
        view={view}
        onNavigate={setView}
        onSearch={() => {
          setView("knowledge");
          searchRef.current?.focus();
        }}
        onCreate={create}
      />
      <div className={menu ? "mobile-sidebar open" : "mobile-sidebar"}>
        <Sidebar
          spaces={spaces.filter((space) => !space.archived)}
          pages={visiblePages}
          spaceId={spaceId}
          selected={selected}
          view={view}
          onView={setView}
          onSpace={(id) => {
            setSpaceId(id);
            setView("knowledge");
          }}
          onSelect={open}
          onCreate={create}
          onSearch={search}
          onArchiveMany={archiveMany}
          onArchiveSpace={archiveSpace}
          draftCount={drafts.length}
          searchRef={searchRef}
        />
      </div>
      {error ? (
        <div className="error-banner" role="alert">
          {error}
          <button aria-label="Закрыть ошибку" onClick={() => setError(null)}>
            ×
          </button>
        </div>
      ) : null}
      {content}
    </div>
  );
}
